// Реестр 3D-моделей. f — упакованная модель (models/pack/*.glb.js), url — glTF-JSON (models/*.json).
// Лицензии: персонажи и животные — Quaternius (CC0), Kenney (CC0), poly.pizza; предметы — Poly Haven (CC0); робот — RobotExpressive (Tomás Laulhé, CC0).
window.MODELS = {
  // герои и персонажи уроков
  heroB: { f: 'boy.glb', h: 1.45, anims: { idle: 'Idle', walk: 'Walk', run: 'Run', act: 'Wave', wave: 'Wave', type: 'Interact' }, speed: 5, carryY: 1.9 },
  heroG: { f: 'woman_casual.glb', h: 1.4, tint: '#ff8fb1', anims: { idle: 'Idle', walk: 'Walking', run: 'Running', act: 'PickUp', sit: 'SitIdle' }, speed: 5, carryY: 1.85 },
  kidB: { f: 'young_man.glb', h: 1.45, tint: '#6aa8ff', anims: { idle: 'Man_Idle', walk: 'Man_Walk', run: 'Man_Run', act: 'Man_Clapping', wave: 'Man_Clapping', sit: 'Man_Sitting', type: 'Man_Clapping' }, speed: 3.2 },
  kidG: { f: 'woman_casual.glb', h: 1.4, anims: { idle: 'Idle', walk: 'Walking', run: 'Running', act: 'PickUp', wave: 'PickUp', sit: 'SitIdle', type: 'PickUp' }, speed: 3.2 },
  teacher: { f: 'woman_dress.glb', h: 1.72, anims: { idle: 'Idle', walk: 'Walk', act: 'Interact', wave: 'Wave', type: 'Interact' }, speed: 3 },
  elder: { f: 'old_man_wizard.glb', h: 1.75, anims: { idle: 'Idle', walk: 'Walk', act: 'PickUp' } },
  bit: { url: 'models/robot.json', robot: true, h: 1.35, anims: { idle: 'Idle', walk: 'Walking', run: 'Running', act: 'ThumbsUp', wave: 'Wave', dance: 'Dance', jump: 'Jump', yes: 'Yes', no: 'No' }, speed: 5 },
  bit2: { url: 'models/robot.json', robot: true, h: 1.6, anims: { idle: 'Idle', walk: 'Walking', act: 'ThumbsUp', wave: 'Wave', dance: 'Dance' } },
  turtle: { f: 'turtle.glb', h: 0.45 },
  // животные и птицы (карта и миры)
  cat: { f: 'cat.glb', h: 0.55 },
  dog: { f: 'dog.glb', h: 0.8, anims: { idle: 'Idle', walk: 'Walk', act: 'Idle_2' } },
  cow: { f: 'cow.glb', h: 1.7, anims: { idle: 'Idle', walk: 'Walk' } },
  horse: { f: 'horse.glb', h: 2.1, anims: { idle: 'Idle', walk: 'Walk', run: 'Gallop' }, speed: 6 },
  camel: { f: 'camel.glb', h: 2.6 },
  sheep: { f: 'sheep.glb', h: 1.0, anims: { idle: 'Idle' } },
  swallow: { f: 'bird_parrot_flying.glb', h: 0.7, fly: true, flyH: 1.4, tint: '#2b4fd8' },
  sparrow: { f: 'bird_parrot_flying.glb', h: 0.6, fly: true, flyH: 1.3, tint: '#a0703a' },
  samruk: { f: 'eagle_flying.glb', h: 2.2, fly: true, flyH: 3, tint: '#ffcf3a' },
  eagle: { f: 'eagle_flying.glb', h: 0.9, fly: true, flyH: 2.4 },
  boat: { f: 'boat.glb', h: 1.2 },
};
// Предметы Poly Haven (glTF-JSON с текстурами): высота по умолчанию в метрах
window.PROPS3D = {
  book_encyclopedia_set_01: 0.55, boombox: 0.55, Camera_01: 0.45, Television_01: 1.0, CashRegister_01: 0.7, binder_notebook: 0.35, fancy_picture_frame_01: 1.1,
  fancy_picture_frame_02: 1.2, standing_picture_frame_01: 0.5, magnifying_glass_01: 0.5, spinning_wheel_01: 1.3, classic_laptop: 0.45, vintage_pocket_watch: 0.3,
  gaming_console: 0.35, security_camera_01: 0.5, desk_lamp_arm_01: 0.8, alarm_clock_01: 0.45, measuring_tape_01: 0.25, spray_paint_bottles: 0.5, vintage_video_camera: 0.6,
  chess_set: 0.45, rubber_duck_toy: 0.4, fire_alarm: 0.4, drawer_cabinet: 1.6, marble_bust_01: 1.1, standing_chalkboard_01: 1.9, SchoolDesk_01: 0.78, SchoolChair_01: 0.85,
  lightbulb_01: 0.35, gamepad: 0.25, circuit_board: 0.3, office_notepads: 0.2, stationery_supplies: 0.3, mantel_clock_01: 0.5, round_spectacles: 0.15,
};
window.PROP_NAME = {
  book_encyclopedia_set_01: 'Книги', boombox: 'Магнитофон', Camera_01: 'Фотоаппарат', Television_01: 'Телевизор', CashRegister_01: 'Касса', binder_notebook: 'Тетрадь',
  fancy_picture_frame_01: 'Картина', fancy_picture_frame_02: 'Портрет', standing_picture_frame_01: 'Фоторамка', magnifying_glass_01: 'Лупа', spinning_wheel_01: 'Прялка',
  classic_laptop: 'Ноутбук', vintage_pocket_watch: 'Карманные часы', gaming_console: 'Игровая приставка', security_camera_01: 'Умная камера', desk_lamp_arm_01: 'Настольная лампа',
  alarm_clock_01: 'Будильник', measuring_tape_01: 'Рулетка', spray_paint_bottles: 'Баллончики с краской', vintage_video_camera: 'Кинокамера', chess_set: 'Шахматы',
  rubber_duck_toy: 'Резиновый утёнок', fire_alarm: 'Датчик дыма', drawer_cabinet: 'Комод', marble_bust_01: 'Скульптура', standing_chalkboard_01: 'Доска',
  SchoolDesk_01: 'Парта', SchoolChair_01: 'Стул', lightbulb_01: 'Лампочка', gamepad: 'Геймпад', circuit_board: 'Плата',
};
