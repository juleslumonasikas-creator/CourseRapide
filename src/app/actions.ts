'use server';

import {
  getPerformanceEncouragement,
  type PerformanceEncouragementInput,
} from '@/ai/flows/performance-encouragement';
import { 
  getDangerAdvice, 
  type DangerAdvisorInput 
} from '@/ai/flows/danger-advisor';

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

export async function getDangerAdviceAction(input: DangerAdvisorInput) {
    try {
        const result = await getDangerAdvice(input);
        if (!result) {
            throw new Error("La réponse de l'IA était vide.");
        }
        return result;
    } catch (error) {
        console.error("Erreur lors de l'obtention des conseils sur les dangers:", error);
        return {
            advice: "Soyez toujours conscient de votre environnement et donnez la priorité à votre sécurité. En cas de doute, ralentissez ou arrêtez-vous."
        };
    }
}
