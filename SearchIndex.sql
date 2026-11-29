CREATE VIRTUAL TABLE IF NOT EXISTS SearchIndex USING fts5(
  rec_id UNINDEXED,
  rec_toi UNINDEXED, 
  rec_timestamp UNINDEXED,
  rec_folder,
  rec_name,
  rec_type,
  rec_title,
  rec_tags,
  rec_body
);
