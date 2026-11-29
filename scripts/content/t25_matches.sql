-- t25: старые матчи с полем «Команды» вида «Урал, Шинник» — явные хозяева/гости в meta (только если ещё не заданы; повтор ничего не пишет)
UPDATE matches SET meta = json_set(CASE WHEN json_valid(meta) THEN meta ELSE '{}' END, '$.home', trim(substr(teams, 1, instr(teams, ',') - 1)), '$.away', trim(substr(teams, instr(teams, ',') + 1)))
WHERE instr(COALESCE(teams, ''), ',') > 0 AND trim(substr(teams, instr(teams, ',') + 1)) <> ''
  AND json_extract(CASE WHEN json_valid(meta) THEN meta ELSE '{}' END, '$.home') IS NULL
  AND json_extract(CASE WHEN json_valid(meta) THEN meta ELSE '{}' END, '$.away') IS NULL;
