import { Record, Item, LabelledValue } from '../types.ts';

const rec1Id = 'rec_1';
const rec2Id = 'rec_2';
const rec3Id = 'rec_3';
const rec4Id = 'rec_4';

export const memoryState = {
  records: [
    { id: rec1Id, userId: 'default', name: 'HDFC HNI Account', tags: ['bank'], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    { id: rec2Id, userId: 'default', name: 'SBI Credit Card', tags: ['credit_card'], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    { id: rec3Id, userId: 'default', name: 'Zerodha Coin Portfolio', tags: ['investment'], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    { id: rec4Id, userId: 'default', name: 'INDmoney US Stocks', tags: ['investment'], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
  ] as Record[],
  items: [
    {
      id: 'item_1', recordId: rec1Id, title: 'Salary Credit', occurrenceDate: new Date(Date.now() - 5 * 24 * 3600000).toISOString(),
      labelledValues: [
        { id: 'lv1', label: 'Amount', value: '350000', valueType: 'Currency' },
        { id: 'lv2', label: 'Transaction Type', value: 'Credit', valueType: 'Text' },
        { id: 'lv3', label: 'Category / Merchant', value: 'Employer', valueType: 'Text' }
      ]
    },
    {
      id: 'item_2', recordId: rec1Id, title: 'Swiggy', occurrenceDate: new Date(Date.now() - 24 * 3600000).toISOString(),
      labelledValues: [
        { id: 'lv4', label: 'Amount', value: '1250.50', valueType: 'Currency' },
        { id: 'lv5', label: 'Transaction Type', value: 'Debit', valueType: 'Text' },
        { id: 'lv6', label: 'Category / Merchant', value: 'Food', valueType: 'Text' }
      ]
    },
    {
      id: 'item_3', recordId: rec2Id, title: 'Outstanding Due', occurrenceDate: new Date().toISOString(),
      reminderDate: new Date(Date.now() + 5 * 24 * 3600000).toISOString(),
      rrule: 'FREQ=MONTHLY;INTERVAL=1;BYMONTHDAY=' + new Date(Date.now() + 5 * 24 * 3600000).getDate(),
      labelledValues: [
        { id: 'lv7', label: 'Amount', value: '45000', valueType: 'Currency' },
        { id: 'lv8', label: 'Transaction Type', value: 'Due', valueType: 'Text' },
        { id: 'lv9', label: 'Category / Merchant', value: 'Credit Card Bill', valueType: 'Text' },
        { id: 'lv_lim', label: 'Credit Limit', value: '200000', valueType: 'Currency' },
        { id: 'lv_stmt', label: 'Statement Generation Day', value: '5', valueType: 'Number' },
        { id: 'lv_due', label: 'Payment Due Day', value: '25', valueType: 'Number' }
      ]
    },
    {
      id: 'item_4', recordId: rec3Id, title: 'Index Fund SIP', occurrenceDate: new Date(Date.now() - 10 * 24 * 3600000).toISOString(),
      labelledValues: [
        { id: 'lv10', label: 'Amount', value: '50000', valueType: 'Currency' },
        { id: 'lv11', label: 'Transaction Type', value: 'Investment', valueType: 'Text' },
        { id: 'lv12', label: 'Category / Merchant', value: 'Mutual Fund', valueType: 'Text' }
      ]
    },
  ] as unknown as Item[],
  recordAttachments: [] as any[],
  smsIngestionLogs: [] as any[],
  users: [] as any[],
  sessions: [] as any[],
  smsParsingRules: [
    {
      id: 'rule_1', userId: 'default', bankName: 'HDFC', isActive: true, 
      regexPattern: '(?:Rs\.?|INR)\s*(?<amount>[\d,]+\.?\d*)\s*(?:debited|spent|deducted).*?(?:a\/c|account|acct|Card).*?(?<account>\d{4}).*?(?:to|at|info)\s+(?<merchant>[A-Za-z0-9\s]+)',
      createdAt: new Date().toISOString()
    }
  ] as any[],
};
