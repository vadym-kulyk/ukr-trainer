/* Налаштування сайту.
   server: "supabase" — вхід учнів за кодом класу, кабінет учителя з поштою й паролем (папка ukr-trainer-server).
   resultsUrl — профілі класів, openUrl — вільні профілі (логін і пароль, без учителя). Порожній рядок вимикає.
   classShow — пауза й показ слайда на пристроях учнів (true: сайт кожного учня питає сервер раз на кілька секунд). */
window.MG_CONFIG = {
  server: "supabase",
  classShow: false,
  resultsUrl: "https://ftbcsubowjwkahlmuofc.supabase.co/functions/v1/api",
  openUrl: "https://ftbcsubowjwkahlmuofc.supabase.co/functions/v1/api"
};
