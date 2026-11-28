import { useApp } from '../app.jsx';
import { navigate, Card, Empty, Icon, callName } from '../ui.jsx';

// Главная после входа (замечания 28.11, стр. 2): спокойный сплошной фон, приветствие по имени и крупные карточки только доступных
// разделов: одна — по центру, две — парой, три — равными колонками, на телефоне — друг под другом. Без фотографий.
const CARDS = {
  metro: { title: 'Метрополитен', icon: 'train', items: ['Инструкции', 'Тесты', 'Билеты'] },
  football: { title: 'Екатеринбург Арена', icon: 'ball', items: ['Обучение по позиции', 'Информация к матчу', 'Тесты'] },
  admin: { title: 'Администрирование', icon: 'gear', items: ['Пользователи и доступ', 'Материалы и вопросы', 'Оформление'] },
};

export function Home() {
  const { user, settings } = useApp();
  const tiles = settings.tiles?.home || [];
  const title = (id) => tiles.find((t) => t.id === id && t.title)?.title;
  const visible = (id) => tiles.find((t) => t.id === id)?.visible !== false;
  const order = (tiles.length ? tiles.map((t) => t.id) : Object.keys(CARDS)).filter((id) => CARDS[id] && user.sections.includes(id) && visible(id));
  return (
    <div class="home">
      <div class="container">
        <h1 class="home-hello">Здравствуйте, {callName(user)}! Добро пожаловать в учебный центр</h1>
        <p class="home-sub">Здесь вы можете изучать материалы своего направления, готовиться и проверять знания</p>
        {user.must_change_password && <Card class="warn">Вам выдан временный пароль. <a href="#/profile">Смените его в личном кабинете</a>.</Card>}
        {order.length ? (
          <div class={`home-cards n${order.length}`}>
            {order.map((id) => (
              <button class="home-card" key={id} onClick={() => navigate('/' + id)}>
                <span class="home-card-icon"><Icon name={CARDS[id].icon} size={34} /></span>
                <span class="home-card-title">{id === 'admin' ? CARDS.admin.title : title(id) || CARDS[id].title}</span>
                <ul>{CARDS[id].items.map((x) => <li key={x}>{x}</li>)}</ul>
                <span class="home-card-go">Открыть →</span>
              </button>
            ))}
          </div>
        ) : <Empty>Вам пока не открыт ни один раздел. Обратитесь к администратору.</Empty>}
      </div>
    </div>
  );
}
