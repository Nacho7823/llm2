export interface SystemTool {
  name: string;
  description: string;
  parameters: any;
  execute: (args: any) => Promise<any>;
}

export const web_get: SystemTool = {
  name: 'web_get',
  description: 'Fetch content from a URL',
  parameters: {
    type: 'object',
    properties: { url: { type: 'string', description: 'The URL to fetch' } },
    required: ['url']
  },
  execute: async ({ url }) => {
    try {
      const response = await fetch(url);
      return (await response.text()).substring(0, 5000);
    } catch (error) {
      return `Error: ${error instanceof Error ? error.message : String(error)}`;
    }
  }
};

export const systemTools = [web_get];
