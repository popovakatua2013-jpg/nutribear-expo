

let Notifications = null
try {
  Notifications = require('expo-notifications')
} catch (e) {
  console.warn('NutriBear: уведомления недоступны в этом окружении —', e?.message || e)
}

export default Notifications
