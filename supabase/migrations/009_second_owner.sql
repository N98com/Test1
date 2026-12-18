-- Tweede eigenaarsaccount: bram@ecobright.nl krijgt dezelfde rechten als
-- bramengbers@hotmail.nl (zie 007_owner_account.sql en 008_deleted_products.sql).
update public.profiles set is_owner = true, role = 'admin' where email = 'bram@ecobright.nl';
