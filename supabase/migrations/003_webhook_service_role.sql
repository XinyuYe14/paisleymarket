-- Lets the Stripe webhook (server only, secret key) read an application and mark its fee as paid.
-- The secret key is never sent to the browser.
grant usage on schema public to service_role;
grant select, update on public.applications to service_role;
