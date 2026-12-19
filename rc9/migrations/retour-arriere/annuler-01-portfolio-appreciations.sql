-- ATTENTION : supprime les appréciations saisies. Les exporter avant : select * from public.gatl_portfolio_appreciations;
drop function if exists public.gatl_t_portfolio_appreciation_set(uuid, text, text, jsonb);
drop function if exists public.gatl_t_portfolio_appreciations(uuid);
drop table if exists public.gatl_portfolio_appreciations;
