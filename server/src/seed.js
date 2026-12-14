import bcrypt from 'bcryptjs';
import { q } from './db.js';

// [название, платформы, жанр, год, сложность, разработчик, издатель, описание]
const GAMES = [
  ['Elden Ring', ['PC', 'PS5', 'Xbox'], 'RPG', 2022, 'Высокая', 'FromSoftware', 'Bandai Namco', 'Открытый мир в тёмном фэнтези от создателей Dark Souls.'],
  ['Hades II', ['PC'], 'Rogue-like', 2025, 'Средняя', 'Supergiant Games', 'Supergiant Games', 'Продолжение культового рогалика о борьбе с богами подземного мира.'],
  ['Stardew Valley', ['PC', 'Switch', 'PS5', 'Xbox'], 'Симулятор', 2016, 'Лёгкая', 'ConcernedApe', 'ConcernedApe', 'Уютный симулятор фермы: земледелие, рыбалка, знакомства.'],
  ["Baldur's Gate 3", ['PC', 'PS5', 'Xbox'], 'RPG', 2023, 'Средняя', 'Larian Studios', 'Larian Studios', 'Большая партийная RPG по мотивам Dungeons & Dragons.'],
  ['Hollow Knight', ['PC', 'Switch', 'PS5', 'Xbox'], 'Платформер', 2017, 'Высокая', 'Team Cherry', 'Team Cherry', 'Метроидвания в мрачном подземном королевстве насекомых.'],
  ['Celeste', ['PC', 'Switch', 'PS5', 'Xbox'], 'Платформер', 2018, 'Высокая', 'Maddy Makes Games', 'Maddy Makes Games', 'Точный платформер о восхождении на гору и борьбе с собой.'],
  ['The Witcher 3: Wild Hunt', ['PC', 'PS5', 'Xbox', 'Switch'], 'RPG', 2015, 'Средняя', 'CD Projekt Red', 'CD Projekt', 'Приключения охотника на чудовищ Геральта в огромном открытом мире.'],
  ['Cyberpunk 2077', ['PC', 'PS5', 'Xbox'], 'RPG', 2020, 'Средняя', 'CD Projekt Red', 'CD Projekt', 'Экшен-RPG в мегаполисе будущего Найт-Сити.'],
  ['Portal 2', ['PC'], 'Головоломка', 2011, 'Средняя', 'Valve', 'Valve', 'Головоломка с порталами, юмором и запоминающимися персонажами.'],
  ['Dark Souls III', ['PC', 'PS4', 'Xbox'], 'RPG', 2016, 'Высокая', 'FromSoftware', 'Bandai Namco', 'Сложная экшен-RPG, завершающая трилогию Dark Souls.'],
  ['Hades', ['PC', 'Switch', 'PS5', 'Xbox'], 'Rogue-like', 2020, 'Средняя', 'Supergiant Games', 'Supergiant Games', 'Рогалик, в котором сын Аида пытается сбежать из подземного мира.'],
  ['Disco Elysium', ['PC', 'PS5', 'Xbox', 'Switch'], 'RPG', 2019, 'Лёгкая', 'ZA/UM', 'ZA/UM', 'Детективная RPG без боёв, построенная на диалогах и навыках.'],
  ['Red Dead Redemption 2', ['PC', 'PS4', 'Xbox'], 'Приключение', 2018, 'Средняя', 'Rockstar Games', 'Rockstar Games', 'История банды ковбоев на закате Дикого Запада.'],
  ['God of War', ['PC', 'PS4', 'PS5'], 'Экшен', 2018, 'Средняя', 'Santa Monica Studio', 'Sony Interactive Entertainment', 'Кратос и его сын отправляются в путешествие по миру скандинавских богов.'],
  ['Civilization VI', ['PC', 'Switch', 'PS4', 'Xbox'], 'Стратегия', 2016, 'Средняя', 'Firaxis Games', '2K', 'Пошаговая стратегия о развитии цивилизации сквозь века.'],
  ['Factorio', ['PC', 'Switch'], 'Симулятор', 2020, 'Средняя', 'Wube Software', 'Wube Software', 'Симулятор автоматизации заводов и логистики.'],
  ['Minecraft', ['PC', 'Switch', 'PS5', 'Xbox'], 'Симулятор', 2011, 'Лёгкая', 'Mojang Studios', 'Mojang Studios', 'Песочница о строительстве, выживании и исследовании блочного мира.'],
  ['Doom Eternal', ['PC', 'PS4', 'Xbox', 'Switch'], 'Шутер', 2020, 'Высокая', 'id Software', 'Bethesda Softworks', 'Быстрый шутер, где демонов нужно уничтожать без остановки.'],
  ['Resident Evil 4', ['PC', 'PS5', 'Xbox'], 'Хоррор', 2023, 'Средняя', 'Capcom', 'Capcom', 'Ремейк классического хоррора про агента Леона Кеннеди.'],
  ['Outer Wilds', ['PC', 'PS4', 'Xbox'], 'Приключение', 2019, 'Средняя', 'Mobius Digital', 'Annapurna Interactive', 'Исследование солнечной системы, застрявшей во временной петле.'],
  ['Slay the Spire', ['PC', 'Switch', 'PS4'], 'Rogue-like', 2019, 'Средняя', 'Mega Crit', 'Mega Crit', 'Карточный рогалик: собирайте колоду и поднимайтесь на шпиль.'],
  ['Sekiro: Shadows Die Twice', ['PC', 'PS4', 'Xbox'], 'Экшен', 2019, 'Высокая', 'FromSoftware', 'Activision', 'Экшен о шиноби в Японии периода Сэнгоку с акцентом на дуэли.'],
  ['Persona 5 Royal', ['PC', 'PS5', 'Switch', 'Xbox'], 'RPG', 2022, 'Лёгкая', 'Atlus', 'Sega', 'JRPG о школьниках, которые становятся Призрачными похитителями.'],
  ['Forza Horizon 5', ['PC', 'Xbox'], 'Гонки', 2021, 'Лёгкая', 'Playground Games', 'Xbox Game Studios', 'Аркадные гонки в открытом мире солнечной Мексики.'],
  ['Terraria', ['PC', 'Switch', 'PS5', 'Xbox'], 'Приключение', 2011, 'Средняя', 'Re-Logic', 'Re-Logic', 'Двухмерная песочница с исследованием, крафтом и боссами.'],
  ['Cuphead', ['PC', 'Switch', 'Xbox'], 'Платформер', 2017, 'Высокая', 'Studio MDHR', 'Studio MDHR', 'Сложный платформер-стрелялка в стиле мультфильмов 1930-х.'],
  ['Ori and the Will of the Wisps', ['PC', 'Switch', 'Xbox'], 'Платформер', 2020, 'Средняя', 'Moon Studios', 'Xbox Game Studios', 'Красивая метроидвания о лесном духе по имени Ори.'],
  ['Half-Life: Alyx', ['PC'], 'Шутер', 2020, 'Средняя', 'Valve', 'Valve', 'Шутер для VR во вселенной Half-Life.'],
  ['The Legend of Zelda: Breath of the Wild', ['Switch'], 'Приключение', 2017, 'Средняя', 'Nintendo', 'Nintendo', 'Свободное исследование Хайрула и свобода в решении задач.'],
  ['Control', ['PC', 'PS5', 'Xbox'], 'Экшен', 2019, 'Средняя', 'Remedy Entertainment', '505 Games', 'Экшен со сверхъестественным сюжетом в изменчивом здании.'],
];

const DEMO_LIB = {
  demo: [
    ['Elden Ring', 'Пройдено', 'PC', '2023-03-01', '2023-05-20', 110, 10],
    ['Hades', 'Пройдено на 100%', 'PC', '2024-01-05', '2024-03-02', 60, 9],
    ['Celeste', 'Пройдено', 'Switch', '2024-06-01', '2024-06-20', 12, 9],
    ['Stardew Valley', 'Играю', 'PC', '2025-02-01', null, 85, 8],
    ['Hollow Knight', 'Брошено', 'PC', '2023-08-10', null, 14, 6],
    ['Hades II', 'В планах', null, null, null, 0, null],
    ['Disco Elysium', 'Пройдено', 'PC', '2025-01-03', '2025-01-30', 28, 10],
  ],
  friend: [
    ['Elden Ring', 'Играю', 'PS5', '2025-04-01', null, 45, 9],
    ['Hades', 'Пройдено', 'PC', '2024-02-01', '2024-02-25', 40, 8],
    ['Portal 2', 'Пройдено', 'PC', '2024-07-01', '2024-07-05', 9, 10],
    ['Celeste', 'В планах', null, null, null, 0, null],
  ],
};

export async function seed() {
  // Администратор (параметры можно изменить через переменные окружения)
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@gamelog.local';
  const adminPass = process.env.ADMIN_PASSWORD || 'admin12345';
  const hasAdmin = (await q("SELECT 1 FROM users WHERE role='admin'")).rowCount;
  if (!hasAdmin) {
    await q("INSERT INTO users (nick,email,password_hash,role) VALUES ('admin',$1,$2,'admin')",
      [adminEmail, await bcrypt.hash(adminPass, 10)]);
    console.log(`Создан администратор: ${adminEmail}`);
  }

  // Начальный каталог игр
  if (!(await q('SELECT 1 FROM games LIMIT 1')).rowCount) {
    for (const g of GAMES) {
      await q(
        `INSERT INTO games (title,platforms,genre,year,difficulty,developer,publisher,description)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
        [g[0], g[1], g[2], g[3], g[4], g[5], g[6], g[7]]
      );
    }
    console.log(`Добавлено игр в каталог: ${GAMES.length}`);
  }

  // Демо-пользователи для показа (отключается SEED_DEMO=false)
  if (process.env.SEED_DEMO !== 'false' && !(await q("SELECT 1 FROM users WHERE nick='demo'")).rowCount) {
    const pass = await bcrypt.hash('demo12345', 10);
    const ids = {};
    for (const nick of ['demo', 'friend']) {
      ids[nick] = (await q('INSERT INTO users (nick,email,password_hash) VALUES ($1,$2,$3) RETURNING id',
        [nick, `${nick}@gamelog.local`, pass])).rows[0].id;
    }
    for (const [nick, rows] of Object.entries(DEMO_LIB)) {
      for (const [title, status, platform, s, f, hours, rating] of rows) {
        const g = (await q('SELECT id FROM games WHERE title=$1', [title])).rows[0];
        if (!g) continue;
        await q(
          `INSERT INTO library (user_id,game_id,status,platform,started_at,finished_at,hours,rating)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
          [ids[nick], g.id, status, platform, s, f, hours, rating]
        );
        await q("INSERT INTO feed_events (user_id,game_id,type,payload) VALUES ($1,$2,'added',$3)", [ids[nick], g.id, status]);
      }
    }
    await q('INSERT INTO friendships (user_id,friend_id) VALUES ($1,$2),($2,$1)', [ids.demo, ids.friend]);
    const list = (await q(
      "INSERT INTO lists (user_id,title,description,is_public) VALUES ($1,'Лучшие игры года','Мой топ',true) RETURNING id", [ids.demo])).rows[0];
    for (const t of ['Elden Ring', 'Disco Elysium', 'Hades']) {
      const g = (await q('SELECT id FROM games WHERE title=$1', [t])).rows[0];
      if (g) await q('INSERT INTO list_games (list_id,game_id) VALUES ($1,$2)', [list.id, g.id]);
    }
    await q("INSERT INTO reviews (user_id,game_id,body,is_public) SELECT $1,id,'Отличный мир и атмосфера, но порог входа высокий.',true FROM games WHERE title='Elden Ring'", [ids.demo]);
    console.log('Созданы демо-пользователи: demo / friend (пароль demo12345)');
  }
}
