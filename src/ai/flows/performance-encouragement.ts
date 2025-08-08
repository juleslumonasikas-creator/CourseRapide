'use server';

/**
 * @fileOverview An AI agent that provides personalized encouragement or rewards based on the user's past running performance.
 *
 * - getPerformanceEncouragement - A function that analyzes performance data and returns encouragement.
 * - PerformanceEncouragementInput - The input type for the getPerformanceEncouragement function.
 * - PerformanceEncouragementOutput - The return type for the getPerformanceEncouragement function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const PerformanceEncouragementInputSchema = z.object({
  duration: z.number().describe('The duration of the running session in seconds.'),
  distance: z.number().describe('The distance covered during the running session in meters.'),
  averageSpeed: z.number().describe('The average speed during the running session in meters per second.'),
  pastPerformances: z
    .array(z.object({
      date: z.string().describe('The date of the past performance (ISO format).'),
      duration: z.number().describe('The duration of the running session in seconds.'),
      distance: z.number().describe('The distance covered during the running session in meters.'),
      averageSpeed: z.number().describe('The average speed during the running session in meters per second.'),
    }))
    .describe('An array of past running performances of the user.'),
});
export type PerformanceEncouragementInput = z.infer<typeof PerformanceEncouragementInputSchema>;

const PerformanceEncouragementOutputSchema = z.object({
  encouragement: z.string().describe('A personalized encouragement message for the user.'),
  suggestion: z.string().optional().describe('A suggestion for the user based on their performance, e.g., sharing on social media.'),
});
export type PerformanceEncouragementOutput = z.infer<typeof PerformanceEncouragementOutputSchema>;

export async function getPerformanceEncouragement(input: PerformanceEncouragementInput): Promise<PerformanceEncouragementOutput> {
  return performanceEncouragementFlow(input);
}

const prompt = ai.definePrompt({
  name: 'performanceEncouragementPrompt',
  input: {schema: PerformanceEncouragementInputSchema},
  output: {schema: PerformanceEncouragementOutputSchema},
  prompt: `You are a personal running coach. Analyze the runner\'s performance and provide encouragement.

Current Run:
- Duration: {{duration}} seconds
- Distance: {{distance}} meters
- Average Speed: {{averageSpeed}} m/sec

Past Performances:
{{#each pastPerformances}}
- Date: {{date}}, Duration: {{duration}} seconds, Distance: {{distance}} meters, Average Speed: {{averageSpeed}} m/sec
{{/each}}

Based on this data, provide a personalized encouragement message to the runner. If the runner has achieved a personal best in any category (distance, speed), suggest sharing their achievement on social media.
Make it concise, no more than 50 words. Focus on positive reinforcement.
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
