CREATE OR REPLACE FUNCTION public.sync_invoice_payment_status() RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE target uuid; total numeric; paid numeric;
BEGIN
 FOR target IN SELECT DISTINCT x FROM unnest(ARRAY[CASE WHEN TG_OP <> 'INSERT' THEN OLD.invoice_id END, CASE WHEN TG_OP <> 'DELETE' THEN NEW.invoice_id END]) x WHERE x IS NOT NULL LOOP
  PERFORM 1 FROM public.invoices WHERE id = target FOR UPDATE;
  SELECT round(coalesce(sum(it.quantity * it.unit_price),0),2) * (1 + i.tax_rate/100) INTO total FROM public.invoices i LEFT JOIN public.invoice_items it ON it.invoice_id=i.id WHERE i.id=target GROUP BY i.tax_rate;
  SELECT coalesce(sum(amount),0) INTO paid FROM public.transactions WHERE invoice_id=target AND direction='in';
  UPDATE public.invoices SET status=CASE WHEN paid <= 0 THEN 'unpaid' WHEN round(paid,2)>=round(total,2) THEN 'paid' ELSE 'partial' END WHERE id=target;
 END LOOP;
 RETURN NULL;
END $$;
CREATE TRIGGER invoice_payment_status AFTER INSERT OR UPDATE OR DELETE ON public.transactions FOR EACH ROW EXECUTE FUNCTION public.sync_invoice_payment_status();
CREATE OR REPLACE FUNCTION public.record_invoice_payment(p_invoice_id uuid, p_amount numeric, p_method text, p_provider text, p_date date) RETURNS uuid LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE inv public.invoices%ROWTYPE; total numeric; paid numeric; tx uuid;
BEGIN
 SELECT * INTO inv FROM public.invoices WHERE id=p_invoice_id FOR UPDATE;
 IF NOT FOUND OR NOT public.owns_business(inv.business_id) THEN RAISE EXCEPTION 'Invoice not available'; END IF;
 IF p_amount IS NULL OR p_amount::text IN ('NaN','Infinity','-Infinity') OR p_amount<=0 OR p_amount<>round(p_amount,2) THEN RAISE EXCEPTION 'Enter a positive amount with at most two decimal places'; END IF;
 IF p_date IS NULL OR p_method IS NULL OR p_method NOT IN ('cash','momo','bank') OR (p_method='momo' AND coalesce(trim(p_provider),'')='') THEN RAISE EXCEPTION 'Choose payment method and date'; END IF;
 IF inv.currency<>(SELECT currency FROM public.businesses WHERE id=inv.business_id) THEN RAISE EXCEPTION 'Invoice currency differs from this book'; END IF;
 SELECT round(coalesce(sum(quantity*unit_price),0),2) INTO total FROM public.invoice_items WHERE invoice_id=inv.id;
 total:=total+round(total*inv.tax_rate/100,2);
 SELECT coalesce(sum(amount),0) INTO paid FROM public.transactions WHERE invoice_id=inv.id AND direction='in';
 IF p_amount>round(total-paid,2) THEN RAISE EXCEPTION 'Payment exceeds outstanding balance'; END IF;
 INSERT INTO public.transactions(business_id,direction,amount,method,provider,category,note,occurred_on,invoice_id) VALUES(inv.business_id,'in',p_amount,p_method,CASE WHEN p_method='momo' THEN p_provider ELSE NULL END,'Sales','Payment for '||inv.number,p_date,inv.id) RETURNING id INTO tx;
 RETURN tx;
END $$;
REVOKE ALL ON FUNCTION public.record_invoice_payment(uuid,numeric,text,text,date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_invoice_payment(uuid,numeric,text,text,date) TO authenticated;
REVOKE ALL ON FUNCTION public.sync_invoice_payment_status() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.sync_invoice_payment_status() TO authenticated, service_role;