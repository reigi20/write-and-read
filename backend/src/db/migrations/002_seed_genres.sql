-- Reference data: the fixed list of genres.
INSERT INTO genres (name) VALUES
  ('Fantasy'),
  ('Romance'),
  ('Science fiction'),
  ('Mystery'),
  ('Thriller'),
  ('Horror'),
  ('Adventure'),
  ('Historical'),
  ('Young adult'),
  ('Poetry'),
  ('Fan fiction'),
  ('Other')
ON CONFLICT (name) DO NOTHING;
