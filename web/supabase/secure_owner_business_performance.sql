revoke all on function public.get_owner_business_performance(uuid, integer) from public;
revoke execute on function public.get_owner_business_performance(uuid, integer) from anon;
grant execute on function public.get_owner_business_performance(uuid, integer) to authenticated;
