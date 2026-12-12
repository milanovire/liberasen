export const PHONE_PATTERN = /^\+[0-9]{1,15}$/;

export const PHONE_HINT = "Must start with + followed by 1–15 digits (e.g. +15551234567)";

export const isValidPhone = (value: string) => PHONE_PATTERN.test(value.trim());
