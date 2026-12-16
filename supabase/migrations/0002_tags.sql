-- 갈래별 태그. tags = {"field":[...], "target":[...], ...}
-- topics(전체 태그 목록)와 tag_text(부분 검색용)는 tags 에서 자동으로 만든다.
alter table kb_items
  add column tags jsonb not null default '{}' check (jsonb_typeof(tags) = 'object'),
  add column tag_text text not null default '';

create function kb_items_tags() returns trigger language plpgsql set search_path = public as $$
begin
  new.topics := array(
    select distinct trim(v)
      from jsonb_each(new.tags) e,
           jsonb_array_elements_text(case when jsonb_typeof(e.value) = 'array' then e.value else '[]'::jsonb end) v
     where trim(v) <> ''
     order by 1);
  new.tag_text := array_to_string(new.topics, ' ');
  return new;
end $$;
revoke execute on function kb_items_tags() from public, anon, authenticated;

create trigger kb_items_tags before insert or update on kb_items for each row execute function kb_items_tags();
create index kb_items_tags_gin on kb_items using gin (tags);
