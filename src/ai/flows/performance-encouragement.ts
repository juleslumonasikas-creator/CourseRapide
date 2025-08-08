'use server';

/**
 * @fileOverview Un agent IA qui fournit des encouragements ou des récompenses personnalisés en fonction des performances de course passées de l'utilisateur.
 *
 * - getPerformanceEncouragement - Une fonction qui analyse les données de performance et renvoie des encouragements.
 * - PerformanceEncouragementInput - Le type d'entrée pour la fonction getPerformanceEncouragement.
 * - PerformanceEncouragementOutput - Le type de retour pour la fonction getPerformanceEncouragement.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const PerformanceEncouragementInputSchema = z.object({
  duration: z.number().describe('La durée de la session de course en secondes.'),
  distance: z.number().describe('La distance parcourue pendant la session de course en mètres.'),
  averageSpeed: z.number().describe('La vitesse moyenne pendant la session de course en mètres par seconde.'),
  pastPerformances: z
    .array(z.object({
      date: z.string().describe('La date de la performance passée (format ISO).'),
      duration: z.number().describe('La durée de la session de course en secondes.'),
      distance: z.number().describe('La distance parcourue pendant la session de course en mètres.'),
      averageSpeed: z.number().describe('La vitesse moyenne pendant la session de course en mètres par seconde.'),
    }))
    .describe('Un tableau des performances de course passées de l\'utilisateur.'),
});
export type PerformanceEncouragementInput = z.infer<typeof PerformanceEncouragementInputSchema>;

const PerformanceEncouragementOutputSchema = z.object({
  encouragement: z.string().describe('Un message d\'encouragement personnalisé pour l\'utilisateur.'),
  suggestion: z.string().optional().describe('Une suggestion pour l\'utilisateur en fonction de ses performances, par exemple, partager sur les réseaux sociaux.'),
});
export type PerformanceEncouragementOutput = z.infer<typeof PerformanceEncouragementOutputSchema>;

export async function getPerformanceEncouragement(input: PerformanceEncouragementInput): Promise<PerformanceEncouragementOutput> {
  return performanceEncouragementFlow(input);
}

const prompt = ai.definePrompt({
  name: 'performanceEncouragementPrompt',
  input: {schema: PerformanceEncouragementInputSchema},
  output: {schema: PerformanceEncouragementOutputSchema},
  prompt: `Vous êtes un coach de course personnel. Analysez les performances du coureur et donnez-lui des encouragements.

Course actuelle:
- Durée: {{duration}} secondes
- Distance: {{distance}} mètres
- Vitesse moyenne: {{averageSpeed}} m/sec

Performances passées:
{{#each pastPerformances}}
- Date: {{date}}, Durée: {{duration}} secondes, Distance: {{distance}} mètres, Vitesse moyenne: {{averageSpeed}} m/sec
{{/each}}

Sur la base de ces données, fournissez un message d'encouragement personnalisé au coureur. Si le coureur a réalisé un record personnel dans n'importe quelle catégorie (distance, vitesse), suggérez de partager son exploit sur les réseaux sociaux.
Soyez concis, pas plus de 50 mots. Mettez l'accent sur le renforcement positif.
`,
});

const performanceEncouragementFlow = ai.defineFlow(
  {
    name: 'performanceEncouragementFlow',
    inputSchema: PerformanceEncouragementInputSchema,
    outputSchema: PerformanceEncouragementOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
