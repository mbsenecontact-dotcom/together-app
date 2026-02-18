import { Injectable } from '@angular/core';
import { Contacts } from '@capacitor-community/contacts';
import { parsePhoneNumberFromString } from 'libphonenumber-js';
import { Capacitor } from '@capacitor/core';

@Injectable({
  providedIn: 'root'
})
export class ContactsService {

  async getNormalizedPhones(): Promise<string[]> {

    if (!Capacitor.isNativePlatform()) {
      alert('Disponible uniquement sur mobile 📱');
      return [];
    }

    const perm = await Contacts.requestPermissions();
    if (!perm.granted) return [];

    const res = await Contacts.getContacts({
      projection: { name: true, phones: true }
    });

    const phones: string[] = [];

    res.contacts.forEach(c => {
      c.phones?.forEach(p => {
        try {
          const phone = parsePhoneNumberFromString(p.number, 'FR');
          if (phone?.number) phones.push(phone.number);
        } catch {}
      });
    });

    return [...new Set(phones)];
  }
}
