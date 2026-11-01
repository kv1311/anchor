import cron from 'node-cron';
import { recordRepository } from './recordRepository.ts';
import { itemRepository } from './itemRepository.ts';
import { isRecurrenceOccurrence } from './recurrence.ts';
import { LabelledValue } from '../types.ts';

const NTFY_TOPIC_URL = process.env.NTFY_TOPIC_URL;

async function sendNtfyPush(message: string) {
  if (!NTFY_TOPIC_URL) return;
  try {
    await fetch(NTFY_TOPIC_URL, {
      method: 'POST',
      body: message,
    });
    console.log(`[Push Notification Sent]: ${message}`);
  } catch (error) {
    console.error(`[Push Notification Failed]:`, error);
  }
}

export function startNotificationScheduler() {
  if (!NTFY_TOPIC_URL) {
    console.log('No NTFY_TOPIC_URL configured. Push notifications disabled.');
    return;
  }

  console.log(`Starting notification scheduler for topic: ${NTFY_TOPIC_URL}`);

  // Run daily at 09:00 AM server time
  cron.schedule('0 9 * * *', async () => {
    console.log('Running daily notification check...');
    try {
      const allRecords = await recordRepository.getAll('default');
      const allItems = await itemRepository.getAll('default');

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const threeDaysFromNow = new Date(today);
      threeDaysFromNow.setDate(today.getDate() + 3);

      const todayStr = today.toISOString().split('T')[0];
      const threeDaysStr = threeDaysFromNow.toISOString().split('T')[0];
      // Recurrence search window, UTC-anchored (UTC midnights, so the generated
      // occurrence date keys line up with todayStr/threeDaysStr).
      const utcWindowStart = new Date(`${todayStr}T00:00:00Z`);
      const utcWindowEnd = new Date(`${threeDaysStr}T00:00:00Z`);
      utcWindowEnd.setUTCDate(utcWindowEnd.getUTCDate() + 1);

      // 1. Due Date Check for Items (reminderDate falls today or in 3 days).
      //    Items with an RRULE are checked against their recurrence occurrences.
      for (const item of allItems) {
        if (item.reminderDate) {
          const remDateStr = item.reminderDate.split('T')[0];
          const isDueToday = item.rrule
            ? isRecurrenceOccurrence(item.rrule, item.reminderDate, todayStr, utcWindowStart, utcWindowEnd)
            : remDateStr === todayStr;
          const isDueInThreeDays = item.rrule
            ? isRecurrenceOccurrence(item.rrule, item.reminderDate, threeDaysStr, utcWindowStart, utcWindowEnd)
            : remDateStr === threeDaysStr;

          if (isDueToday) {
            const amountLv = item.labelledValues.find(lv => lv.label === 'Amount');
            const amtStr = amountLv ? ` of ₹${amountLv.value}` : '';
            await sendNtfyPush(`🚨 Due Today: ${item.title}${amtStr} is due today!`);
          } else if (isDueInThreeDays) {
            const amountLv = item.labelledValues.find(lv => lv.label === 'Amount');
            const amtStr = amountLv ? ` of ₹${amountLv.value}` : '';
            await sendNtfyPush(`⚠️ Upcoming Due: ${item.title}${amtStr} is due in 3 days.`);
          }
        }
      }

      // 2. Credit Card Check (Statement Generation Day or Payment Due Day)
      const currentDay = today.getDate();
      const creditCards = allRecords.filter(r => r.tags.includes('credit_card'));

      for (const cc of creditCards) {
        // Need to fetch latest items to see balance, or we can just parse LV from the record if we attached it there.
        // As per prompt: "When creating or editing an Account Record tagged with #credit_card, allow the user to input three custom Labelled Values: Credit Limit, Statement Generation Day, Payment Due Day"
        // Wait, Labelled Values are on ITEMS, not RECORDS in our schema.
        // Let's check schema: `item_labelled_values` is linked to items. Records do not have labelled values in the DB.
        
        // So where do we store Credit Limit, Statement Generation Day, Payment Due Day?
        // Prompt says: "using our existing two-tier schema (Records + Labelled Values)... allow the user to input three custom Labelled Values"
        // This implies they might be stored on a specific Item (like a "Configuration" item) or perhaps the prompt meant to say "we'll use Items to store these values".
        // Often, people store account metadata as a special Item, e.g. title: "Account Settings".
        
        const ccSettingsItem = allItems.find(i => i.recordId === cc.id && i.title === 'Account Settings');
        if (ccSettingsItem) {
          const genDay = ccSettingsItem.labelledValues.find(lv => lv.label === 'Statement Generation Day')?.value;
          const dueDay = ccSettingsItem.labelledValues.find(lv => lv.label === 'Payment Due Day')?.value;

          if (genDay && parseInt(genDay) === currentDay) {
            await sendNtfyPush(`📄 Statement Generated: Your statement for ${cc.name} is generated today.`);
          }
          if (dueDay && parseInt(dueDay) === currentDay) {
            await sendNtfyPush(`🚨 Credit Card Due: Payment for ${cc.name} is due today!`);
          }
        }
      }

    } catch (err) {
      console.error('Error during notification scheduler execution:', err);
    }
  });
}
