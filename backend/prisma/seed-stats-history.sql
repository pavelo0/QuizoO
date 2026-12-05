-- One-off history for the demo account percheck298 only.
-- Safe to re-run: fixed ids, no deletes.

DO $$
DECLARE
  v_user TEXT := 'seed_demo_user';
  flash_mods TEXT[] := ARRAY[
    'stats_hist_fc_history',
    'stats_hist_fc_bio',
    'stats_hist_fc_lang',
    'seed_ru_demo_flashcards'
  ];
  quiz_mods TEXT[] := ARRAY[
    'stats_hist_qz_logic',
    'stats_hist_qz_geo',
    'stats_hist_qz_math',
    'seed_ru_demo_quiz'
  ];
  knowns INT[] := ARRAY[3, 3, 4, 4, 3, 4, 5, 4, 5, 5, 6, 6];
  corrects INT[] := ARRAY[4, 5, 4, 6, 5, 6, 7, 6, 7, 6, 7, 8];
  i INT;
  known INT;
  correct INT;
  total_cards INT := 6;
  total_q INT := 8;
  at_flash TIMESTAMP;
  at_quiz TIMESTAMP;
  fs_id TEXT;
  qs_id TEXT;
  score NUMERIC;
  xp INT;
  day0 TIMESTAMP;
BEGIN
  IF (SELECT email FROM users WHERE id = v_user) IS DISTINCT FROM 'percheck298@gmail.com' THEN
    RAISE EXCEPTION 'refusing to seed: percheck298 account was not found';
  END IF;

  day0 := date_trunc('day', NOW());

  INSERT INTO modules (
    id, "userId", title, description, type, "customScoring", "createdAt", "updatedAt"
  )
  VALUES
    (
      'stats_hist_fc_history', v_user,
      'История: даты и события',
      'Короткие карточки по истории.',
      'FLASHCARD', false,
      day0 - INTERVAL '100 days', day0 - INTERVAL '98 days'
    ),
    (
      'stats_hist_fc_bio', v_user,
      'Биология: клетка',
      'Карточки по устройству клетки.',
      'FLASHCARD', false,
      day0 - INTERVAL '75 days', day0 - INTERVAL '73 days'
    ),
    (
      'stats_hist_fc_lang', v_user,
      'Английский: базовые слова',
      'Небольшой набор слов для повторения.',
      'FLASHCARD', false,
      day0 - INTERVAL '45 days', day0 - INTERVAL '43 days'
    ),
    (
      'stats_hist_qz_logic', v_user,
      'Логика: короткие задачи',
      'Несколько вопросов на внимательность.',
      'QUIZ', false,
      day0 - INTERVAL '95 days', day0 - INTERVAL '93 days'
    ),
    (
      'stats_hist_qz_geo', v_user,
      'География: страны и столицы',
      'Короткий тест по географии.',
      'QUIZ', false,
      day0 - INTERVAL '60 days', day0 - INTERVAL '58 days'
    ),
    (
      'stats_hist_qz_math', v_user,
      'Алгебра: уравнения',
      'Несколько уравнений для разминки.',
      'QUIZ', false,
      day0 - INTERVAL '28 days', day0 - INTERVAL '26 days'
    )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO cards (id, "moduleId", question, answer, "orderIndex", "createdAt")
  VALUES
    ('stats_hist_c_hist_1', 'stats_hist_fc_history', 'В каком году началась Великая Отечественная война?', 'В 1941 году.', 0, day0 - INTERVAL '100 days'),
    ('stats_hist_c_hist_2', 'stats_hist_fc_history', 'Кто был первым императором России?', 'Пётр I.', 1, day0 - INTERVAL '100 days'),
    ('stats_hist_c_hist_3', 'stats_hist_fc_history', 'В каком году крестили Русь?', 'В 988 году.', 2, day0 - INTERVAL '100 days'),
    ('stats_hist_c_hist_4', 'stats_hist_fc_history', 'Как называлась столица Древней Руси?', 'Киев.', 3, day0 - INTERVAL '100 days'),
    ('stats_hist_c_hist_5', 'stats_hist_fc_history', 'Кто написал «Историю государства Российского»?', 'Николай Карамзин.', 4, day0 - INTERVAL '100 days'),
    ('stats_hist_c_hist_6', 'stats_hist_fc_history', 'В каком году отменили крепостное право?', 'В 1861 году.', 5, day0 - INTERVAL '100 days'),
    ('stats_hist_c_bio_1', 'stats_hist_fc_bio', 'Что хранит ядро клетки?', 'Наследственную информацию.', 0, day0 - INTERVAL '75 days'),
    ('stats_hist_c_bio_2', 'stats_hist_fc_bio', 'Где в клетке идёт синтез белка?', 'На рибосомах.', 1, day0 - INTERVAL '75 days'),
    ('stats_hist_c_bio_3', 'stats_hist_fc_bio', 'Какой органоид даёт клетке энергию?', 'Митохондрия.', 2, day0 - INTERVAL '75 days'),
    ('stats_hist_c_bio_4', 'stats_hist_fc_bio', 'Как называется полупроницаемая оболочка клетки?', 'Мембрана.', 3, day0 - INTERVAL '75 days'),
    ('stats_hist_c_bio_5', 'stats_hist_fc_bio', 'Что делает хлоропласт?', 'Участвует в фотосинтезе.', 4, day0 - INTERVAL '75 days'),
    ('stats_hist_c_bio_6', 'stats_hist_fc_bio', 'Как называется внутренняя среда клетки?', 'Цитоплазма.', 5, day0 - INTERVAL '75 days'),
    ('stats_hist_c_lang_1', 'stats_hist_fc_lang', 'Как переводится слово apple?', 'Яблоко.', 0, day0 - INTERVAL '45 days'),
    ('stats_hist_c_lang_2', 'stats_hist_fc_lang', 'Как переводится слово river?', 'Река.', 1, day0 - INTERVAL '45 days'),
    ('stats_hist_c_lang_3', 'stats_hist_fc_lang', 'Как переводится слово book?', 'Книга.', 2, day0 - INTERVAL '45 days'),
    ('stats_hist_c_lang_4', 'stats_hist_fc_lang', 'Как переводится слово friend?', 'Друг.', 3, day0 - INTERVAL '45 days'),
    ('stats_hist_c_lang_5', 'stats_hist_fc_lang', 'Как переводится слово city?', 'Город.', 4, day0 - INTERVAL '45 days'),
    ('stats_hist_c_lang_6', 'stats_hist_fc_lang', 'Как переводится слово weather?', 'Погода.', 5, day0 - INTERVAL '45 days')
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO questions (
    id, "moduleId", "questionText", type, "allowMultipleAnswers", "orderIndex", points, "createdAt"
  )
  VALUES
    ('stats_hist_q_logic_1', 'stats_hist_qz_logic', 'Сколько будет 2 + 2 × 2?', 'CHOICE', false, 0, 1, day0 - INTERVAL '95 days'),
    ('stats_hist_q_logic_2', 'stats_hist_qz_logic', 'Что тяжелее: килограмм ваты или килограмм железа?', 'CHOICE', false, 1, 1, day0 - INTERVAL '95 days'),
    ('stats_hist_q_logic_3', 'stats_hist_qz_logic', 'Продолжите ряд: 2, 4, 8, …', 'CHOICE', false, 2, 1, day0 - INTERVAL '95 days'),
    ('stats_hist_q_logic_4', 'stats_hist_qz_logic', 'Сколько месяцев в году имеют 28 дней?', 'CHOICE', false, 3, 1, day0 - INTERVAL '95 days'),
    ('stats_hist_q_logic_5', 'stats_hist_qz_logic', 'Если все розы — цветы, то роза — это…', 'CHOICE', false, 4, 1, day0 - INTERVAL '95 days'),
    ('stats_hist_q_geo_1', 'stats_hist_qz_geo', 'Столица Франции?', 'CHOICE', false, 0, 1, day0 - INTERVAL '60 days'),
    ('stats_hist_q_geo_2', 'stats_hist_qz_geo', 'Самый большой океан?', 'CHOICE', false, 1, 1, day0 - INTERVAL '60 days'),
    ('stats_hist_q_geo_3', 'stats_hist_qz_geo', 'На каком материке находится Египет?', 'CHOICE', false, 2, 1, day0 - INTERVAL '60 days'),
    ('stats_hist_q_geo_4', 'stats_hist_qz_geo', 'Столица Японии?', 'CHOICE', false, 3, 1, day0 - INTERVAL '60 days'),
    ('stats_hist_q_geo_5', 'stats_hist_qz_geo', 'Какая река протекает через Лондон?', 'CHOICE', false, 4, 1, day0 - INTERVAL '60 days'),
    ('stats_hist_q_math_1', 'stats_hist_qz_math', 'Корень уравнения x + 3 = 10?', 'CHOICE', false, 0, 1, day0 - INTERVAL '28 days'),
    ('stats_hist_q_math_2', 'stats_hist_qz_math', 'Чему равно 3²?', 'CHOICE', false, 1, 1, day0 - INTERVAL '28 days'),
    ('stats_hist_q_math_3', 'stats_hist_qz_math', 'Сколько будет 15% от 200?', 'CHOICE', false, 2, 1, day0 - INTERVAL '28 days'),
    ('stats_hist_q_math_4', 'stats_hist_qz_math', 'Решение уравнения 2x = 8?', 'CHOICE', false, 3, 1, day0 - INTERVAL '28 days'),
    ('stats_hist_q_math_5', 'stats_hist_qz_math', 'Чему равна сумма углов треугольника?', 'CHOICE', false, 4, 1, day0 - INTERVAL '28 days')
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO question_options (id, "questionId", text, "isCorrect")
  VALUES
    ('stats_hist_o_logic_1a', 'stats_hist_q_logic_1', '6', true),
    ('stats_hist_o_logic_1b', 'stats_hist_q_logic_1', '8', false),
    ('stats_hist_o_logic_2a', 'stats_hist_q_logic_2', 'Они весят одинаково', true),
    ('stats_hist_o_logic_2b', 'stats_hist_q_logic_2', 'Железо', false),
    ('stats_hist_o_logic_3a', 'stats_hist_q_logic_3', '16', true),
    ('stats_hist_o_logic_3b', 'stats_hist_q_logic_3', '12', false),
    ('stats_hist_o_logic_4a', 'stats_hist_q_logic_4', 'Все двенадцать', true),
    ('stats_hist_o_logic_4b', 'stats_hist_q_logic_4', 'Только февраль', false),
    ('stats_hist_o_logic_5a', 'stats_hist_q_logic_5', 'Цветок', true),
    ('stats_hist_o_logic_5b', 'stats_hist_q_logic_5', 'Дерево', false),
    ('stats_hist_o_geo_1a', 'stats_hist_q_geo_1', 'Париж', true),
    ('stats_hist_o_geo_1b', 'stats_hist_q_geo_1', 'Лион', false),
    ('stats_hist_o_geo_2a', 'stats_hist_q_geo_2', 'Тихий', true),
    ('stats_hist_o_geo_2b', 'stats_hist_q_geo_2', 'Атлантический', false),
    ('stats_hist_o_geo_3a', 'stats_hist_q_geo_3', 'Африка', true),
    ('stats_hist_o_geo_3b', 'stats_hist_q_geo_3', 'Азия', false),
    ('stats_hist_o_geo_4a', 'stats_hist_q_geo_4', 'Токио', true),
    ('stats_hist_o_geo_4b', 'stats_hist_q_geo_4', 'Киото', false),
    ('stats_hist_o_geo_5a', 'stats_hist_q_geo_5', 'Темза', true),
    ('stats_hist_o_geo_5b', 'stats_hist_q_geo_5', 'Сена', false),
    ('stats_hist_o_math_1a', 'stats_hist_q_math_1', '7', true),
    ('stats_hist_o_math_1b', 'stats_hist_q_math_1', '13', false),
    ('stats_hist_o_math_2a', 'stats_hist_q_math_2', '9', true),
    ('stats_hist_o_math_2b', 'stats_hist_q_math_2', '6', false),
    ('stats_hist_o_math_3a', 'stats_hist_q_math_3', '30', true),
    ('stats_hist_o_math_3b', 'stats_hist_q_math_3', '15', false),
    ('stats_hist_o_math_4a', 'stats_hist_q_math_4', '4', true),
    ('stats_hist_o_math_4b', 'stats_hist_q_math_4', '16', false),
    ('stats_hist_o_math_5a', 'stats_hist_q_math_5', '180°', true),
    ('stats_hist_o_math_5b', 'stats_hist_q_math_5', '90°', false)
  ON CONFLICT (id) DO NOTHING;

  FOR i IN 0..11 LOOP
    known := knowns[i + 1];
    correct := corrects[i + 1];
    at_flash := day0 - ((11 - i) * 7 + 4) * INTERVAL '1 day' + INTERVAL '12 hours';
    at_quiz := day0 - ((11 - i) * 7 + 2) * INTERVAL '1 day' + INTERVAL '16 hours';
    fs_id := 'stats_hist_fs_w' || lpad(i::text, 2, '0');
    qs_id := 'stats_hist_qs_w' || lpad(i::text, 2, '0');
    score := round((correct * 100.0 / total_q)::numeric, 1);
    xp := 15 + round(score / 10)::int;

    INSERT INTO flashcard_sessions (
      id, "userId", "moduleId", "totalCards", "knownCount", "unknownCount", "completedAt"
    )
    VALUES (
      fs_id, v_user, flash_mods[1 + (i % 4)],
      total_cards, known, total_cards - known, at_flash
    )
    ON CONFLICT (id) DO NOTHING;

    INSERT INTO xp_events (id, "userId", activity, "sourceId", points, "createdAt")
    VALUES (
      'stats_hist_xp_' || fs_id, v_user, 'FLASHCARD', fs_id, 10 + known, at_flash
    )
    ON CONFLICT (activity, "sourceId") DO NOTHING;

    INSERT INTO quiz_sessions (
      id, "userId", "moduleId", "totalQuestions", "correctCount", "scorePercent",
      "completedAt", "pointsEarned", "pointsMax"
    )
    VALUES (
      qs_id, v_user, quiz_mods[1 + (i % 4)],
      total_q, correct, score, at_quiz, correct, total_q
    )
    ON CONFLICT (id) DO NOTHING;

    INSERT INTO xp_events (id, "userId", activity, "sourceId", points, "createdAt")
    VALUES (
      'stats_hist_xp_' || qs_id, v_user, 'QUIZ', qs_id, xp, at_quiz
    )
    ON CONFLICT (activity, "sourceId") DO NOTHING;
  END LOOP;

  FOR i IN 8..11 LOOP
    known := 4 + (i % 3);
    at_flash := day0 - ((11 - i) * 7 + 5) * INTERVAL '1 day' + INTERVAL '12 hours';
    fs_id := 'stats_hist_fs_x' || lpad(i::text, 2, '0');
    INSERT INTO flashcard_sessions (
      id, "userId", "moduleId", "totalCards", "knownCount", "unknownCount", "completedAt"
    )
    VALUES (
      fs_id, v_user, flash_mods[1 + (i % 4)],
      total_cards, known, total_cards - known, at_flash
    )
    ON CONFLICT (id) DO NOTHING;
    INSERT INTO xp_events (id, "userId", activity, "sourceId", points, "createdAt")
    VALUES (
      'stats_hist_xp_' || fs_id, v_user, 'FLASHCARD', fs_id, 10 + known, at_flash
    )
    ON CONFLICT (activity, "sourceId") DO NOTHING;
  END LOOP;

  INSERT INTO flashcard_sessions (
    id, "userId", "moduleId", "totalCards", "knownCount", "unknownCount", "completedAt"
  )
  VALUES
    ('stats_hist_fs_d2', v_user, 'stats_hist_fc_lang', 6, 5, 1, day0 - INTERVAL '2 days' + INTERVAL '12 hours'),
    ('stats_hist_fs_today', v_user, 'seed_ru_demo_flashcards', 8, 6, 2, day0 + INTERVAL '12 hours')
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO quiz_sessions (
    id, "userId", "moduleId", "totalQuestions", "correctCount", "scorePercent",
    "completedAt", "pointsEarned", "pointsMax"
  )
  VALUES (
    'stats_hist_qs_today', v_user, 'seed_ru_demo_quiz',
    7, 6, 85.7, day0 + INTERVAL '16 hours', 6, 7
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO xp_events (id, "userId", activity, "sourceId", points, "createdAt")
  VALUES
    ('stats_hist_xp_stats_hist_fs_d2', v_user, 'FLASHCARD', 'stats_hist_fs_d2', 15, day0 - INTERVAL '2 days' + INTERVAL '12 hours'),
    ('stats_hist_xp_stats_hist_fs_today', v_user, 'FLASHCARD', 'stats_hist_fs_today', 16, day0 + INTERVAL '12 hours'),
    ('stats_hist_xp_stats_hist_qs_today', v_user, 'QUIZ', 'stats_hist_qs_today', 24, day0 + INTERVAL '16 hours')
  ON CONFLICT (activity, "sourceId") DO NOTHING;
END $$;
