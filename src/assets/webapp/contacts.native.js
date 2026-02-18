import { isNative } from "./platform.js";

export async function getNormalizedPhones() {

  if (!isNative()) {
    console.log("Contacts non disponibles sur Web");
    return [];
  }

  const { Contacts } = await import('@capacitor-community/contacts');
  const { parsePhoneNumberFromString } = await import('libphonenumber-js');

  const perm = await Contacts.requestPermissions();
  if (!perm.granted) return [];

  const res = await Contacts.getContacts({
    projection: { name: true, phones: true }
  });

  const phones = [];

  res.contacts.forEach(c => {
    c.phones?.forEach(p => {
      try {
        const phone = parsePhoneNumberFromString(p.number, "FR");
        if (phone?.number) phones.push(phone.number);
      } catch {}
    });
  });

  return [...new Set(phones)];
}
