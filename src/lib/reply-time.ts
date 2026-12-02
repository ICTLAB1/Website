/**
 * How quickly we promise to be in touch after an enquiry, requirement or
 * message. One number, used by the confirmation pages and the automatic reply
 * email, so they cannot disagree. Change it here and nowhere else.
 */
export const REPLY_WITHIN_HOURS = 24;

export const REPLY_WITHIN_LABEL = REPLY_WITHIN_HOURS === 24 ? "one working day" : `${REPLY_WITHIN_HOURS} hours`;
