import { ParsedUpiTransaction } from '../../types.js';
import { dbStore, DEFAULT_CATEGORIES } from '../db/store.js';

export class UpiParserService {
  /**
   * Default merchant-to-category keyword map
   */
  private static DEFAULT_MERCHANT_MAP: Record<string, string> = {
    'swiggy': 'cat_food',
    'zomato': 'cat_food',
    'mcdonalds': 'cat_food',
    'starbucks': 'cat_food',
    'dominos': 'cat_food',
    'kfc': 'cat_food',
    'zepto': 'cat_groceries',
    'blinkit': 'cat_groceries',
    'bigbasket': 'cat_groceries',
    'instamart': 'cat_groceries',
    'amazon': 'cat_shopping',
    'flipkart': 'cat_shopping',
    'myntra': 'cat_shopping',
    'ajio': 'cat_shopping',
    'uber': 'cat_travel',
    'ola': 'cat_travel',
    'rapido': 'cat_travel',
    'irctc': 'cat_travel',
    'indigo': 'cat_travel',
    'hpcl': 'cat_fuel',
    'bpcl': 'cat_fuel',
    'iocl': 'cat_fuel',
    'petrol': 'cat_fuel',
    'shell': 'cat_fuel',
    'airtel': 'cat_mobile',
    'jio': 'cat_mobile',
    'vodafone': 'cat_mobile',
    'vi': 'cat_mobile',
    'bescom': 'cat_bills',
    'tneb': 'cat_bills',
    'electricity': 'cat_bills',
    'tataplay': 'cat_bills',
    'netflix': 'cat_sub',
    'spotify': 'cat_sub',
    'youtube': 'cat_sub',
    'hotstar': 'cat_sub',
    'bookmyshow': 'cat_ent',
    'pvr': 'cat_ent',
    'apollo': 'cat_health',
    'pharmeasy': 'cat_health',
    '1mg': 'cat_health',
    'zerodha': 'cat_invest',
    'groww': 'cat_invest'
  };

  /**
   * Parse notification or SMS text
   */
  public static parseNotificationText(text: string, userId: string): ParsedUpiTransaction {
    const rawText = text.trim();
    const now = new Date();
    const currentDateStr = now.toISOString().split('T')[0];
    const currentTimeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    let amount = 0;
    let merchant = 'Unknown Merchant';
    let upiReference: string | undefined = undefined;
    let paymentMethod = 'UPI';

    // 1. EXTRACT AMOUNT
    // Examples: "Rs 250.00", "Rs.250", "INR 1,250.50", "paid Rs 450", "debited by 850.00"
    const amountRegexes = [
      /(?:Rs\.?|INR|₹)\s*([\d,]+(?:\.\d{1,2})?)/i,
      /(?:debited|paid|sent)\s+(?:by|of)?\s*(?:Rs\.?|INR|₹)?\s*([\d,]+(?:\.\d{1,2})?)/i,
      /([\d,]+(?:\.\d{1,2})?)\s*(?:debited|paid|sent)/i
    ];

    for (const regex of amountRegexes) {
      const match = rawText.match(regex);
      if (match && match[1]) {
        const val = parseFloat(match[1].replace(/,/g, ''));
        if (!isNaN(val) && val > 0) {
          amount = val;
          break;
        }
      }
    }

    // 2. EXTRACT UPI REFERENCE NUMBER
    // Examples: "UPI Ref 421839102834", "Ref No 9812739812", "Txn ID 123456789012"
    const upiRefRegexes = [
      /(?:UPI\s*Ref|Ref\s*No|Txn\s*ID|Reference|Ref)\s*[:.-]?\s*([A-Za-z0-9]{8,18})/i,
      /(?:UPI\/|RRN:)\s*([0-9]{10,14})/i
    ];

    for (const regex of upiRefRegexes) {
      const match = rawText.match(regex);
      if (match && match[1]) {
        upiReference = match[1].trim();
        break;
      }
    }

    // 3. EXTRACT MERCHANT
    // Examples: "to VPA swiggy@icici", "paid to Zomato", "at Amazon.in", "to HPCL PETROL PUMP", "to Swiggy"
    const merchantRegexes = [
      /(?:paid to|sent to|to VPA|to merchant|to)\s+([A-Za-z0-9\s&'-]+?)(?:\s+via|\s+Ref|\s+UPI|\s+on|\.\s*|$)/i,
      /at\s+([A-Za-z0-9\s&'-]+?)(?:\s+via|\s+Ref|\s+UPI|\s+on|\.\s*|$)/i,
      /for\s+([A-Za-z0-9\s&'-]+?)(?:\s+via|\s+Ref|\s+UPI|\s+on|\.\s*|$)/i
    ];

    for (const regex of merchantRegexes) {
      const match = rawText.match(regex);
      if (match && match[1]) {
        const candidate = match[1].trim();
        // Skip common stop words
        if (!['a/c', 'account', 'your', 'bank', 'upi'].includes(candidate.toLowerCase()) && candidate.length > 2) {
          merchant = candidate;
          break;
        }
      }
    }

    // Fallback merchant if not extracted
    if (merchant === 'Unknown Merchant' && rawText.length > 0) {
      // try to capture any uppercase name or brand word
      const words = rawText.split(/\s+/);
      const upperWord = words.find(w => w.length > 3 && /^[A-Z]/.test(w) && !['DEBITED', 'CREDITED', 'SUCCESS', 'PAYMENT', 'YOUR'].includes(w.toUpperCase()));
      if (upperWord) {
        merchant = upperWord;
      }
    }

    // 4. CATEGORY SUGGESTION (Checks user's custom merchant rules first, then default map)
    let suggestedCategoryId = 'cat_other';
    let suggestedCategoryName = 'Other';

    const userRules = dbStore.getMerchantRules(userId);
    const merchantLower = merchant.toLowerCase();

    // Check user explicit rules
    const matchedRule = userRules.find(r => merchantLower.includes(r.merchantKeyword.toLowerCase()));
    if (matchedRule) {
      suggestedCategoryId = matchedRule.categoryId;
    } else {
      // Check default keyword map
      for (const [key, catId] of Object.entries(this.DEFAULT_MERCHANT_MAP)) {
        if (merchantLower.includes(key) || rawText.toLowerCase().includes(key)) {
          suggestedCategoryId = catId;
          break;
        }
      }
    }

    const categories = dbStore.getCategoriesForUser(userId);
    const categoryObj = categories.find(c => c.id === suggestedCategoryId);
    if (categoryObj) {
      suggestedCategoryName = categoryObj.name;
    }

    // 5. CONFIDENCE SCORE & DUPLICATE DETECTION
    let confidenceScore = 0.5;
    if (amount > 0) confidenceScore += 0.2;
    if (merchant !== 'Unknown Merchant') confidenceScore += 0.2;
    if (upiReference) confidenceScore += 0.1;

    // Check duplicate
    const existing = dbStore.findDuplicateExpense(userId, upiReference, amount, merchant, currentDateStr);
    const isDuplicate = !!existing;

    return {
      amount,
      merchant,
      upiReference,
      paymentMethod,
      date: currentDateStr,
      time: currentTimeStr,
      rawText,
      suggestedCategoryId,
      suggestedCategoryName,
      confidenceScore: Math.min(confidenceScore, 1.0),
      isDuplicate,
      matchedExpenseId: existing?.id
    };
  }
}
