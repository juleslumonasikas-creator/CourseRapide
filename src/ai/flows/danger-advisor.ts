'use server';

/**
 * @fileOverview Un agent IA qui identifie les dangers potentiels pendant la course et fournit des conseils pour les éviter.
 *
 * - getDangerAdvice - Une fonction qui analyse la description d'un danger et fournit des conseils.
 * - DangerAdvisorInput - Le type d'entrée pour la fonction getDangerAdvice.
 * - DangerAdvisorOutput - Le type de retour pour la fonction getDangerAdvice.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const DangerAdvisorInputSchema = z.object({
  dangerDescription: z.string().describe("La description du danger rencontré par le coureur."),
});
export type DangerAdvisorInput = z.infer<typeof DangerAdvisorInputSchema>;

const DangerAdvisorOutputSchema = z.object({
  advice: z.string().describe("Conseil exploitable pour éviter le danger décrit à l'avenir."),
});
export type DangerAdvisorOutput = z.infer<typeof DangerAdvisorOutputSchema>;

export async function getDangerAdvice(input: DangerAdvisorInput): Promise<DangerAdvisorOutput> {
  return dangerAdvisorFlow(input);
}

const prompt = ai.definePrompt({
  name: 'dangerAdvisorPrompt',
  input: {schema: DangerAdvisorInputSchema},
  output: {schema: DangerAdvisorOutputSchema},
  prompt: `Vous êtes un expert en sécurité de la course à pied. Un coureur a signalé un danger pendant sa course. Analysez la description suivante et fournissez des conseils concis et pratiques pour éviter cette situation à l'avenir.

Description du danger: {{{dangerDescription}}}

Fournissez des conseils clairs et faciles à comprendre. Concentrez-vous sur des mesures préventives.
Soyez concis, pas plus de 50 mots.
`,
});

const dangerAdvisorFlow = ai.defineFlow(
  {
    name: 'dangerAdvisorFlow',
    inputSchema: DangerAdvisorInputSchema,
    outputSchema: DangerAdvisorOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
