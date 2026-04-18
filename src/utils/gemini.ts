import type { CheckItem } from '../types';

export class GeminiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'GeminiError';
  }
}

// helper to convert generic file to base64
const fileToGenerativePart = async (file: File) => {
  const base64EncodedDataPromise = new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64 = (reader.result as string).split(',')[1];
      resolve(base64);
    };
    reader.readAsDataURL(file);
  });
  
  return {
    inlineData: {
      data: await base64EncodedDataPromise,
      mimeType: file.type
    },
  };
};

export const generateChecklistFromFile = async (apiKey: string, file: File): Promise<CheckItem[]> => {
  if (!apiKey) throw new GeminiError('Missing API Key');

  const filePart = await fileToGenerativePart(file);

  const promptText = `
You are an expert educational AI. 
Analyze the provided course syllabus (which could be an image or PDF) and extract the hierarchical structure of topics into a study checklist.

RULES:
1. Extract the content into a hierarchy: Module (level 0) -> Topic (level 1) -> Subtopic (level 2).
2. ONLY output valid JSON. Do not include markdown formatting or backticks around the JSON.
3. Use this strict JSON schema:
[
  {
    "id": "unique-id-1",
    "title": "Module Title",
    "level": 0,
    "completed": false,
    "children": [
      {
         "id": "unique-id-2",
         "title": "Topic Title",
         "level": 1,
         "completed": false,
         "children": [...]
      }
    ]
  }
]
4. Do not output anything other than the JSON array.
`;

  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: promptText },
              filePart
            ]
          }
        ],
        generationConfig: {
          responseMimeType: "application/json"
        }
      })
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new GeminiError(errorData.error?.message || 'Failed to analyze syllabus');
    }

    const data = await response.json();
    
    // Extract JSON from response
    const outputText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!outputText) {
      throw new GeminiError('Did not receive a valid response from the AI.');
    }

    // Sometimes the model might still prepend markdown chunks despite strictly telling it not to.
    const cleanJSON = outputText.replace(/^\s*```json/i, '').replace(/```\s*$/i, '');
    const parsed = JSON.parse(cleanJSON);
    
    return parsed as CheckItem[];
  } catch (err: any) {
    console.error('Gemini API Error:', err);
    throw new GeminiError(err.message || 'An unexpected error occurred during analysis.');
  }
};
