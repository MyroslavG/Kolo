-- Run against a test database with an admin, an unclaimed and an owned listing.
begin;
do $test$
declare target uuid; claimed uuid; req uuid; admin uuid; t timestamptz; count_seen integer;
begin
 select id,updated_at into strict target,t from public.businesses where status='published' and registration_id is null and owner_id is null limit 1;
 select id into strict claimed from public.businesses where status='published' and owner_id is not null limit 1;
 select id into strict admin from public.profiles where role='admin' limit 1;
 set local role anon;
 insert into public.business_listing_requests(business_id,kind,email,details)
 select target,k,'test@example.invalid','No delivery - transaction test' from unnest(array['claim','edit','remove']) k;
 insert into public.business_listing_requests(business_id,kind,email,details) values(target,'edit','test@example.invalid','No delivery - transaction test');
 begin
   perform 1 from public.business_listing_requests;
   raise exception 'Guest access should be denied';
 exception when insufficient_privilege then null; end;
 begin
   insert into public.business_listing_requests(business_id,kind,email,details) values(claimed,'edit','test@example.invalid','Should fail');
   raise exception 'Claimed should be denied';
 exception when raise_exception then if sqlerrm <> 'Listing is not available' then raise; end if; end;
 begin
   insert into public.business_listing_requests(business_id,kind,email,details) values(target,'claim','invalid','abc');
   raise exception 'Invalid email accepted';
 exception when check_violation then null; end;
 reset role;
 set local role authenticated;
 select count(*) into count_seen from public.business_listing_requests;
 if count_seen<>0 then raise exception 'User inbox disclosure'; end if;
 perform set_config('request.jwt.claim.sub',admin::text,true);
 select count(*) into count_seen from public.business_listing_requests where business_id=target and email='test@example.invalid';
 if count_seen<>3 then raise exception 'Inbox or dedup failed %',count_seen; end if;
 select id into strict req from public.business_listing_requests where business_id=target and kind='edit' and email='test@example.invalid';
 perform public.review_listing_request(req,'corrected',t,(select to_jsonb(b)||'{"name":"Only a rolled-back test","website":"https://example.invalid"}'::jsonb from public.businesses b where b.id=target));
 select updated_at into strict t from public.businesses where id=target and name='Only a rolled-back test';
 select id into strict req from public.business_listing_requests where business_id=target and kind='remove' and email='test@example.invalid';
 perform public.review_listing_request(req,'removed',t,null);
 if not exists (select 1 from public.businesses where id=target and status='hidden') then raise exception 'hide failed'; end if;
 if (select count(*) from public.business_listing_requests where business_id=target and email='test@example.invalid')<>1 then raise exception 'PII not cleared'; end if;
 reset role;
end $test$;
rollback;
