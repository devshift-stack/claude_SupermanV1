class ProviderWrapper {
  constructor() {
    this.providers = {
      openai: {
        name: 'OpenAI',
        models: ['gpt-4', 'gpt-4-turbo', 'gpt-3.5-turbo'],
        defaultModel: 'gpt-4-turbo',
        apiKeyEnv: 'OPENAI_API_KEY',
        baseUrl: process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1'
      },
      anthropic: {
        name: 'Anthropic',
        models: ['claude-3-opus-20240229', 'claude-3-sonnet-20240229', 'claude-3-haiku-20240307'],
        defaultModel: 'claude-3-sonnet-20240229',
        apiKeyEnv: 'ANTHROPIC_API_KEY',
        baseUrl: process.env.ANTHROPIC_BASE_URL || 'https://api.anthropic.com/v1'
      },
      openrouter: {
        name: 'OpenRouter',
        models: ['openai/gpt-4-turbo', 'anthropic/claude-3-opus', 'google/gemini-pro'],
        defaultModel: 'openai/gpt-4-turbo',
        apiKeyEnv: 'OPENROUTER_API_KEY',
        baseUrl: process.env.OPENROUTER_BASE_URL || 'https://openrouter.ai/api/v1'
      }
    };
  }

  // Completion ausführen
  async complete({ provider, prompt, options = {} }) {
    const config = this.providers[provider];
    if (!config) {
      throw new Error(`Unbekannter Provider: ${provider}`);
    }

    const apiKey = process.env[config.apiKeyEnv];
    if (!apiKey) {
      throw new Error(`API-Key nicht gefunden: ${config.apiKeyEnv}`);
    }

    const model = options.model || config.defaultModel;

    switch (provider) {
      case 'openai':
      case 'openrouter':
        return this.callOpenAIFormat(config, apiKey, prompt, model, options);
      case 'anthropic':
        return this.callAnthropic(config, apiKey, prompt, model, options);
      default:
        throw new Error(`Provider nicht implementiert: ${provider}`);
    }
  }

  // OpenAI-Format API Call (OpenAI, OpenRouter)
  async callOpenAIFormat(config, apiKey, prompt, model, options) {
    const response = await fetch(`${config.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
        ...(config.name === 'OpenRouter' && {
          'HTTP-Referer': process.env.APP_URL || process.env.FRONTEND_URL || 'http://localhost:3000',
          'X-Title': 'GPT Superman Supervisor'
        })
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: options.systemPrompt || 'Du bist ein hilfreicher Assistent.' },
          { role: 'user', content: prompt }
        ],
        max_tokens: options.maxTokens || 2048,
        temperature: options.temperature || 0.7
      })
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`${config.name} API Error: ${error}`);
    }

    const data = await response.json();
    return {
      content: data.choices[0].message.content,
      model: data.model,
      usage: data.usage,
      provider: config.name
    };
  }

  // Anthropic API Call
  async callAnthropic(config, apiKey, prompt, model, options) {
    const response = await fetch(`${config.baseUrl}/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model,
        max_tokens: options.maxTokens || 2048,
        system: options.systemPrompt || 'Du bist ein hilfreicher Assistent.',
        messages: [
          { role: 'user', content: prompt }
        ]
      })
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Anthropic API Error: ${error}`);
    }

    const data = await response.json();
    return {
      content: data.content[0].text,
      model: data.model,
      usage: data.usage,
      provider: 'Anthropic'
    };
  }

  // Verfügbare Provider auflisten
  listProviders() {
    return Object.keys(this.providers).map(key => ({
      id: key,
      name: this.providers[key].name,
      models: this.providers[key].models,
      configured: !!process.env[this.providers[key].apiKeyEnv]
    }));
  }

  // Provider-Details abrufen
  getProvider(providerId) {
    return this.providers[providerId] || null;
  }
}

module.exports = ProviderWrapper;
