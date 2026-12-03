-- Sample test so you can try the site straight away. Run after schema.sql.
-- Safe to delete later: delete from public.tests where title = 'Cranial nerves - sample';

do $$
declare
  t uuid;
  qid uuid;
begin
  insert into public.tests (title, topic, description, duration_minutes, published)
  values (
    'Cranial nerves - sample',
    'Neuroanatomy',
    'Seven sample questions to check that the site works. Replace with your own tests.',
    10,
    true
  )
  returning id into t;

  insert into public.questions (test_id, position, text, options, multi, topic, explanation)
  values (t, 1, 'Through which foramen does the maxillary nerve (second branch of the trigeminal nerve) leave the skull?',
    '[{"key":"a","text":"Foramen spinosum"},{"key":"b","text":"Foramen rotundum"},{"key":"c","text":"Foramen ovale"},{"key":"d","text":"Superior orbital fissure"}]'::jsonb,
    false, 'Cranial nerves', 'V2 passes through the foramen rotundum. V3 uses the foramen ovale and V1 the superior orbital fissure.')
  returning id into qid;
  insert into public.question_keys values (qid, array['b']);

  insert into public.questions (test_id, position, text, options, multi, topic, explanation)
  values (t, 2, 'Which cranial nerve leaves the brainstem between the pyramid and the olive?',
    '[{"key":"a","text":"Glossopharyngeal nerve (IX)"},{"key":"b","text":"Accessory nerve (XI)"},{"key":"c","text":"Hypoglossal nerve (XII)"},{"key":"d","text":"Vagus nerve (X)"}]'::jsonb,
    false, 'Cranial nerves', 'The hypoglossal nerve emerges in the preolivary sulcus. IX, X and XI leave behind the olive.')
  returning id into qid;
  insert into public.question_keys values (qid, array['c']);

  insert into public.questions (test_id, position, text, options, multi, topic, explanation)
  values (t, 3, 'Which muscle is innervated by the abducens nerve?',
    '[{"key":"a","text":"Medial rectus"},{"key":"b","text":"Inferior oblique"},{"key":"c","text":"Lateral rectus"},{"key":"d","text":"Superior oblique"}]'::jsonb,
    false, 'Cranial nerves', 'Remember LR6 SO4: lateral rectus by VI, superior oblique by IV, the rest by III.')
  returning id into qid;
  insert into public.question_keys values (qid, array['c']);

  insert into public.questions (test_id, position, text, options, multi, topic, explanation)
  values (t, 4, 'Which muscles are innervated by the accessory nerve?',
    '[{"key":"a","text":"Rhomboid muscles"},{"key":"b","text":"Sternocleidomastoid"},{"key":"c","text":"Biceps brachii"},{"key":"d","text":"Trapezius"}]'::jsonb,
    true, 'Cranial nerves', 'The accessory nerve (XI) supplies sternocleidomastoid and trapezius. The rhomboids are supplied by the dorsal scapular nerve.')
  returning id into qid;
  insert into public.question_keys values (qid, array['b','d']);

  insert into public.questions (test_id, position, text, options, multi, topic, explanation)
  values (t, 5, 'Through which structure does the chorda tympani leave the skull?',
    '[{"key":"a","text":"Stylomastoid foramen"},{"key":"b","text":"Petrotympanic fissure"},{"key":"c","text":"Foramen spinosum"},{"key":"d","text":"Petrosquamous fissure"}]'::jsonb,
    false, 'Cranial nerves', 'The chorda tympani exits through the petrotympanic fissure and then joins the lingual nerve.')
  returning id into qid;
  insert into public.question_keys values (qid, array['b']);

  insert into public.questions (test_id, position, text, options, multi, topic, explanation)
  values (t, 6, 'Which cranial nerve emerges from the dorsal surface of the brainstem?',
    '[{"key":"a","text":"Oculomotor nerve (III)"},{"key":"b","text":"Trochlear nerve (IV)"},{"key":"c","text":"Trigeminal nerve (V)"},{"key":"d","text":"Abducens nerve (VI)"}]'::jsonb,
    false, 'Cranial nerves', 'The trochlear nerve is the only cranial nerve that exits dorsally.')
  returning id into qid;
  insert into public.question_keys values (qid, array['b']);

  insert into public.questions (test_id, position, text, options, multi, topic, explanation)
  values (t, 7, 'Which structures take part in forming the pharyngeal plexus?',
    '[{"key":"a","text":"Vagus nerve"},{"key":"b","text":"Glossopharyngeal nerve"},{"key":"c","text":"Trigeminal nerve"},{"key":"d","text":"Sympathetic trunk"}]'::jsonb,
    true, 'Cranial nerves', 'The plexus is formed by pharyngeal branches of IX and X plus sympathetic fibres from the superior cervical ganglion.')
  returning id into qid;
  insert into public.question_keys values (qid, array['a','b','d']);
end;
$$;
