ALTER TABLE public.invoices DROP CONSTRAINT IF EXISTS invoices_status_check;
ALTER TABLE public.invoices ADD CONSTRAINT invoices_status_check CHECK (status IN ('unpaid','partial','paid'));

CREATE OR REPLACE FUNCTION public.sync_invoice_payment_status()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
DECLARE target uuid; subtotal numeric; total numeric; paid numeric;
BEGIN
 FOR target IN SELECT DISTINCT x FROM unnest(ARRAY[CASE WHEN TG_OP <> 'INSERT' THEN OLD.invoice_id END, CASE WHEN TG_OP <> 'DELETE' THEN NEW.invoice_id END]) x WHERE x IS NOT NULL LOOP
  PERFORM 1 FROM public.invoices WHERE id = target FOR UPDATE;
  SELECT round(coalesce(sum(it.quantity * it.unit_price),0),2) INTO subtotal FROM public.invoice_items it WHERE it.invoice_id = target;
  total := coalesce((SELECT round(subtotal + round(subtotal * i.tax_rate / 100, 2), 2) FROM public.invoices i WHERE i.id = target), subtotal);
  SELECT coalesce(sum(amount),0) INTO paid FROM public.transactions WHERE invoice_id = target AND direction = 'in';
  UPDATE public.invoices SET status = CASE WHEN paid <= 0 THEN 'unpaid' WHEN round(paid,2) >= round(total,2) THEN 'paid' ELSE 'partial' END WHERE id = target;
 END LOOP;
 RETURN NULL;
END
$function$;