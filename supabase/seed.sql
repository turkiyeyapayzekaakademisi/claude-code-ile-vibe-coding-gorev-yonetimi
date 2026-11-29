-- STAGE 3 ONLY. After migration 20261126120000_add_task_owner.sql every task
-- needs an owner (user_id NOT NULL), so this file no longer works.
-- Optional training data (same sample tasks used in Stages 1–2).
-- Run after the migration in the Supabase SQL Editor.
insert into public.tasks (title, description, priority, completed, created_at, updated_at) values
  ('Haftalık ekip toplantısı notlarını paylaş', 'Toplantıda alınan kararları ve sorumluları ekip kanalına yaz.', 'high',   false, '2026-11-24T09:30:00Z', '2026-11-24T09:30:00Z'),
  ('Müşteri geri bildirimlerini incele',         null,                                                            'medium', false, '2026-11-23T14:10:00Z', '2026-11-23T14:10:00Z'),
  ('Proje planını güncelle',                     'Aşama tarihlerini ve kabul ölçütlerini gözden geçir.',          'high',   true,  '2026-11-22T11:00:00Z', '2026-11-23T08:45:00Z'),
  ('Sunum taslağı hazırla',                      'Eğitim sonu sunumu için 10 slaytlık bir taslak oluştur.',       'low',    false, '2026-11-21T16:20:00Z', '2026-11-21T16:20:00Z'),
  ('Faturaları arşivle',                         null,                                                            'low',    true,  '2026-11-20T10:05:00Z', '2026-11-21T09:00:00Z');
