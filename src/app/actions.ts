// @ts-nocheck
'use server';

import {
  getPerformanceEncouragement,
  PerformanceEncouragementInput,
} from '@/ai/flows/performance-encouragement';

export async function getEncouragementAction(input: PerformanceEncouragementInput) {
  try {
    const result = await getPerformanceEncouragement(input);
    if (!result) {
      throw new Error("AI response was empty.");
    }
    return result;
  } catch (error) {
    console.error('Error getting encouragement:', error);
    // Provide a graceful fallback
    return {
      encouragement: "Great effort on your run! Every step is a victory.",
      suggestion: "Make sure to cool down and hydrate.",
    };
  }
}
