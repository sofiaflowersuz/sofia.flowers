import { useI18n } from '../lib/i18n';
import { SHOP } from '../lib/shop';

const text = {
  uz: {
    title: 'Maxfiylik siyosati', updated: 'Yangilangan sana: 2026-yil 26-dekabr',
    sections: [
      ['Qanday ma’lumot olamiz', [
        'Google orqali kirsangiz: ismingiz, email manzilingiz va Google akkauntingizning raqami. Parolingizni, xatlaringizni va kontaktlaringizni ko‘rmaymiz.',
        'Buyurtma berganda: telefon raqami, yetkazish manzili, xaritada belgilagan joyingiz, tabriknoma matni, sovg‘a bo‘lsa qabul qiluvchining ismi va telefoni.',
        'Kabinetda: buyurtmalar tarixi, ballar, o‘yin natijalari, olingan bonuslar va taklif havolasi orqali kelgan do‘stlar.',
      ]],
      ['Nima uchun kerak', [
        'Buyurtmani tasdiqlash, tayyorlash va yetkazish, ballarni hisoblash hamda kabinetingizga kirish uchun. Ma’lumotni reklama uchun ishlatmaymiz va sotmaymiz.',
      ]],
      ['Kim ko‘radi', [
        'Do‘kon xodimlari va buyurtmani olib boradigan kuryer. Sayt Vercel serverlarida, ma’lumotlar bazasi Supabase’da (Irlandiya) saqlanadi. Xaritani ochsangiz, u OpenStreetMap serverlaridan yuklanadi.',
      ]],
      ['Brauzeringizda nima saqlanadi', [
        'Kabinetga kirganingizni eslab turadigan cookie, shuningdek savat, til, sevimli gullar va to‘ldirilgan buyurtma ma’lumotlari. Reklama va kuzatuv cookie’lari yo‘q.',
      ]],
      ['Ma’lumotni ko‘rish yoki o‘chirish', [
        'Ism va telefoningizni kabinetda o‘zgartirasiz. Ma’lumotlaringizni o‘chirishni xohlasangiz, bizga qo‘ng‘iroq qiling. Google’ga bergan ruxsatni Google akkauntingiz sozlamalarida bekor qilasiz.',
      ]],
    ],
    contact: 'Savol bo‘lsa',
  },
  ru: {
    title: 'Политика конфиденциальности', updated: 'Дата обновления: 26 декабря 2026 года',
    sections: [
      ['Какие данные мы получаем', [
        'При входе через Google: ваше имя, email и номер аккаунта Google. Пароль, письма и контакты мы не видим.',
        'При заказе: телефон, адрес доставки, отметка на карте, текст открытки, а для подарка имя и телефон получателя.',
        'В кабинете: история заказов, баллы, результаты игры, полученные бонусы и друзья, пришедшие по вашей ссылке.',
      ]],
      ['Зачем они нужны', [
        'Чтобы подтвердить, собрать и доставить заказ, начислить баллы и открыть ваш кабинет. Мы не используем данные для рекламы и не продаём их.',
      ]],
      ['Кто их видит', [
        'Сотрудники магазина и курьер, который везёт заказ. Сайт работает на серверах Vercel, база данных хранится в Supabase (Ирландия). Если открыть карту, она загружается с серверов OpenStreetMap.',
      ]],
      ['Что хранится в браузере', [
        'Cookie, который помнит ваш вход, а также корзина, язык, избранные цветы и заполненные данные заказа. Рекламных и отслеживающих cookie нет.',
      ]],
      ['Как посмотреть или удалить данные', [
        'Имя и телефон можно изменить в кабинете. Чтобы удалить свои данные, позвоните нам. Доступ, выданный Google, отзывается в настройках аккаунта Google.',
      ]],
    ],
    contact: 'Если есть вопросы',
  },
} as const;

export function PrivacyPage() {
  const { lang } = useI18n();
  const t = text[lang];
  return (
    <div className="wrap page">
      <div className="page-head"><h1>{t.title}</h1><p>{t.updated}</p></div>
      <article className="sheet legal">
        {t.sections.map(([title, lines]) => (
          <section key={title}>
            <h2>{title}</h2>
            {lines.map((line) => <p key={line}>{line}</p>)}
          </section>
        ))}
        <section>
          <h2>{t.contact}</h2>
          <p>Sofia Flowers, <a href={`tel:${SHOP.phone}`}>{SHOP.phoneText}</a></p>
        </section>
      </article>
    </div>
  );
}
