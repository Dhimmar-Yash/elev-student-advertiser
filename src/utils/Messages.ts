export const Messages = {
  COMMON: {
    ACCESS_TOKEN: "access_token",
  },
  TOAST: {
    LOGIN_SUCCESS: "Innlogging vellykket",
    LOGIN_FAILED: "Innlogging mislyktes",
    LOGOUT_SUCCESS: "Logget ut",
    LOGOUT_FAILED: "Utlogging mislyktes",
    SAVED_LOCALLY: "Lagret lokalt",
    DELETED: "Oppføringen ble slettet",
  },
  ERROR_MESSAGES: {
    REQUIRED: (field: string) => `${field} er påkrevd.`,
    EMAIL: "Vennligst oppgi en gyldig e-postadresse.",
    INVALID_DATE_RANGE: "Sluttdato må være lik eller etter startdato.",
    MIN_LENGTH: (length: number, field: string) =>
      `${field} må inneholde minst ${length} tegn.`,
  },
};

export default Messages;
