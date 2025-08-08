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
      throw new Error("La réponse de l'IA était vide.");
    }
    return result;
  } catch (error) {
    console.error('Erreur lors de l\'obtention des encouragements:', error);
    // Fournir une alternative gracieuse
    return {
      encouragement: "Bel effort sur votre course ! Chaque pas est une victoire.",
      suggestion: "Assurez-vous de bien vous refroidir et de vous hydrater.",
    };
  }
}
