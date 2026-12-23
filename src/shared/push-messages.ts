import type { Messages } from './i18n'

const nl = {
  title: 'Meldingen',
  text: 'Een bericht op dit toestel, ’s ochtends, als een aangifte bijna moet of als je een meting vergat. Is er niets dringends, dan komt er niets.',
  turnOn: 'Meldingen aanzetten',
  turnOff: 'Uitzetten',
  on: 'Staan aan op dit toestel.',
  denied: 'Je browser houdt meldingen van deze pagina tegen. Laat ze toe in de instellingen van je browser en probeer opnieuw.',
  unsupported: 'Deze browser kan geen meldingen tonen.',
  notOffered: 'Meldingen zijn hier niet beschikbaar.',
  homeScreen: 'Op een iPhone of iPad lukt dit vanaf je beginscherm: tik onderaan op Deel, kies Zet op beginscherm, en open gruitlog daar. Zet daarna hier de meldingen aan.',
}
export const PUSH_MESSAGES: Messages<typeof nl> = {
  nl,
  fr: {
    title: 'Notifications',
    text: 'Un message sur cet appareil, le matin, quand une déclaration est bientôt due ou quand vous avez oublié une mesure. Rien d’urgent, pas de message.',
    turnOn: 'Activer les notifications',
    turnOff: 'Désactiver',
    on: 'Activées sur cet appareil.',
    denied: 'Votre navigateur bloque les notifications de cette page. Autorisez-les dans les paramètres du navigateur et réessayez.',
    unsupported: 'Ce navigateur ne peut pas afficher de notifications.',
    notOffered: 'Les notifications ne sont pas disponibles ici.',
    homeScreen: 'Sur un iPhone ou un iPad, cela fonctionne depuis l’écran d’accueil : touchez Partager en bas, choisissez Sur l’écran d’accueil, et ouvrez gruitlog à partir de là. Activez ensuite les notifications ici.',
  },
  en: {
    title: 'Notifications',
    text: 'A message on this device, in the morning, when a return is almost due or when you forgot a reading. Nothing urgent, no message.',
    turnOn: 'Turn on notifications',
    turnOff: 'Turn off',
    on: 'On, on this device.',
    denied: 'Your browser blocks notifications from this page. Allow them in the browser’s settings and try again.',
    unsupported: 'This browser can’t show notifications.',
    notOffered: 'Notifications are not available here.',
    homeScreen: 'On an iPhone or iPad this works from the home screen: tap Share at the bottom, choose Add to Home Screen, and open gruitlog there. Then turn the notifications on here.',
  },
}
