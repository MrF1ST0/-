
import { GoogleGenAI, Type, Part } from "@google/genai";
import { AppSettings, CompanyInfo, AssistantAdvice } from '../types';
import { COVER_LETTER_BASE_INSTRUCTIONS } from "../constants";

if (!process.env.API_KEY) {
  throw new Error("API_KEY environment variable is not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const fileToGenerativePart = async (file: File): Promise<Part> => {
  const base64EncodedData = await new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve((reader.result as string).split(',')[1]);
    reader.readAsDataURL(file);
  });
  return {
    inlineData: {
      data: base64EncodedData,
      mimeType: file.type,
    },
  };
};

const matchDetailSchema = {
    type: Type.OBJECT,
    properties: {
        requirement: {
            type: Type.STRING,
            description: "Прямая, краткая цитата требования из ОПИСАНИЯ ВАКАНСИИ."
        },
        evidence: {
            type: Type.STRING,
            description: "Прямая, краткая цитата из РЕЗЮМЕ или ДОПОЛНИТЕЛЬНОЙ ИНФОРМАЦИИ, которая подтверждает или относится к требованию. Если подтверждения нет, укажи причину (например, 'Не найдено в резюме')."
        }
    },
    required: ["requirement", "evidence"]
};

const analysisResponseSchema = {
  type: Type.OBJECT,
  properties: {
    coverLetter: {
      type: Type.STRING,
      description: "Полностью сгенерированный, персонализированный текст сопроводительного письма, отформатированный с абзацами (используя '\\n\\n' между ними). Этот текст не должен содержать никаких мета-комментариев.",
    },
     aiCommentary: {
      type: Type.STRING,
      description: "Твой мета-комментарий для пользователя. Кратко объясни (2-3 пункта), какие из пользовательских правил (из секции 'ГЛАВНЫЕ ПРАВИЛА') ты применил и приведи пример. Например: '- Правило «Использовать цифры» применено в 3-м абзаце, где ваш опыт представлен как «...увеличение на 25%».' Это нужно для прозрачности."
    },
    matchPercentage: {
      type: Type.INTEGER,
      description: "Целое число от 0 до 100, представляющее соответствие профиля кандидата вакансии.",
    },
    salaryInfo: {
      type: Type.STRING,
      description: "Извлеченная информация о зарплате или компенсации. Укажи 'Не указано', если не найдено.",
    },
    testTaskInfo: {
      type: Type.STRING,
      description: "Информация о необходимом тестовом задании. Укажи 'Не найдено', если не упоминается.",
    },
    workConditions: {
      type: Type.STRING,
      description: "Ключевые условия работы, такие как удаленка, гибрид, офис, гибкие часы и т.д. Отформатируй в виде списка с маркерами (например, '- Полная удаленка\\n- График 5/2').",
    },
    codeWord: {
      type: Type.STRING,
      description: "Если в описании вакансии найдено конкретное кодовое слово или фраза, которую просят включить в отклик, укажи его здесь. Если кодовое слово не найдено, ПОЛНОСТЬЮ ОПУСТИ это поле из JSON-ответа.",
    },
    companyName: {
        type: Type.STRING,
        description: "Название компании-работодателя."
    },
    jobTitle: {
        type: Type.STRING,
        description: "Название должности."
    },
    matchAnalysis: {
        type: Type.OBJECT,
        description: "Детальный анализ соответствия с цитатами.",
        properties: {
            positive: {
                type: Type.ARRAY,
                items: matchDetailSchema,
                description: "Список из 3-4 ключевых требований, которые НАПРЯМУЮ и однозначно подтверждаются резюме или доп. информацией."
            },
            disputable: {
                type: Type.ARRAY,
                items: matchDetailSchema,
                description: "Список из 1-2 требований, которые подтверждаются КОСВЕННО или частично. Например, вакансия требует 'управление командой', а в резюме есть 'менторство'."
            },
            negative: {
                type: Type.ARRAY,
                items: matchDetailSchema,
                description: "Список из 2-3 ключевых требований, которые НЕ найдены в резюме или соответствуют ему слабо."
            }
        },
        required: ["positive", "disputable", "negative"]
    },
    jobResponsibilities: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: "Список из 4-6 ключевых обязанностей, извлеченных из описания вакансии. (например, 'Разработка пользовательских интерфейсов на React')."
    }
  },
  required: ["coverLetter", "aiCommentary", "matchPercentage", "salaryInfo", "testTaskInfo", "workConditions", "companyName", "jobTitle", "matchAnalysis", "jobResponsibilities"],
};

export const generateAnalysisAndCoverLetter = async (
  resumeText: string,
  supplementaryResumeText: string,
  vacancyText: string,
  companyUrl: string,
  companyDescription: string,
  keyAccents: string,
  companyFile: File | null,
  prefilledData: { jobTitle: string; companyName: string } | null,
  settings: AppSettings
) => {
    const userParts: Part[] = [];

    // 1. Add Resume and Supplementary Info
    userParts.push({ text: `\n\n**Текст основного резюме кандидата:**\n\`\`\`\n${resumeText}\n\`\`\`` });
    if (supplementaryResumeText.trim()) {
        userParts.push({ text: `\n\n**Дополнительная информация о кандидате (детали проектов, портфолио):**\n\`\`\`\n${supplementaryResumeText}\n\`\`\`` });
    }

    // 2. Add Company Presentation File if exists
    if (companyFile) {
        userParts.push(await fileToGenerativePart(companyFile));
    }

    const generationRules = (settings.customRules && settings.customRules.trim() !== '') 
      ? settings.customRules
      : COVER_LETTER_BASE_INSTRUCTIONS;
    
    let promptText = `
      Как экспертный AI-карьерный ассистент, твоя задача — сгенерировать персонализированное сопроводительное письмо и проанализировать заявку на работу. Ты ДОЛЖЕН использовать ОБА документа: основное резюме и дополнительную информацию для анализа.
      
      **ГЛАВНЫЕ ПРАВИЛА ГЕНЕРАЦИИ ПИСЬМА (ВЫСШИЙ ПРИОРИТЕТ):**
      Ты ДОЛЖЕН строго следовать правилам, изложенным в этом документе.
      \`\`\`
      ${generationRules}
      \`\`\`
      `;
    
    if (prefilledData) {
        promptText += `
        **ПРЕДВАРИТЕЛЬНО ИЗВЛЕЧЕННЫЕ ДАННЫЕ (ВЫСШИЙ ПРИОРИТЕТ):**
        - Название должности: ${prefilledData.jobTitle}
        - Название компании: ${prefilledData.companyName}
        Эти данные уже известны. Ты ДОЛЖЕН использовать их при заполнении полей 'jobTitle' и 'companyName' в итоговом JSON. Твоя основная задача — проанализировать текст вакансии ниже для всех остальных полей.
        `;
    }

    if (keyAccents.trim()) {
      promptText += `
      **КЛЮЧЕВЫЕ АКЦЕНТЫ ОТ КАНДИДАТА (КРИТИЧЕСКИ ВАЖНО):**
      При составлении основной части письма ты ОБЯЗАН сфокусироваться на следующих тезисах, предоставленных кандидатом. Интегрируй их в текст, используя метод STAR и напрямую связывая с потребностями компании, извлеченными из вакансии.
      \`\`\`
      ${keyAccents}
      \`\`\`
      `;
    }
      
    promptText += `
      **ПРАВИЛО №2: МЕТОД STAR (КРИТИЧЕСКИ ВАЖНО)**
      Для основной части письма НЕ просто перечисляй обязанности. Для каждого ключевого требования вакансии найди релевантный опыт в резюме или доп. информации и опиши его по методу **STAR**:
      1.  **Situation/Task (Ситуация/Задача):** Опиши контекст или проблему из твоего прошлого опыта.
      2.  **Action (Действие):** Расскажи, что конкретно ты сделал, какие инструменты использовал.
      3.  **Result (Результат):** Укажи измеримый результат твоих действий (цифры, проценты, завершенные проекты). Свяжи этот результат с потребностями компании из вакансии.
      Это сделает текст убедительным и конкретным.
      
      **ДОПОЛНИТЕЛЬНЫЕ ИНСТРУКЦИИ И СТИЛЬ ОТ ПОЛЬЗОВАТЕЛЯ (Второстепенно):**
      - Тон голоса: ${settings.tone}
      - Дополнительные инструкции: ${settings.instructions}
      - Примеры для подражания: ${settings.examples || 'Не предоставлены.'}

      **ВХОДНЫЕ ДАННЫЕ ДЛЯ ЭТОЙ КОНКРЕТНОЙ ЗАДАЧИ:**
      1.  **Резюме и доп. информация:** Предоставлены в виде текста выше. Проанализируй навыки, опыт и достижения из ОБОИХ источников.
      2.  **Описание вакансии:**
          \`\`\`
          ${vacancyText}
          \`\`\`
    `;

    if(companyUrl.trim()) {
        promptText += `3.  **Сайт компании:** ${companyUrl} (Используй это для исследования, чтобы понять культуру компании, ценности и последние новости).\n`;
    }
    if(companyDescription.trim()) {
        promptText += `4.  **Описание компании от пользователя:** \`\`\`${companyDescription}\`\`\` (Эта информация имеет высокий приоритет, используй ее для персонализации).\n`;
    }
    if(companyFile) {
        promptText += `5.  **Презентация/файл о компании:** Прикреплен дополнительный файл с информацией о компании. Проанализируй его содержимое для более глубокой персонализации.\n`;
    }
    
    promptText += `
      **ЗАДАЧА:**
      Выполни всесторонний анализ и сгенерируй JSON.
      - **Сопроводительное письмо (coverLetter):** Напиши убедительное, персонализированное письмо, применяя метод STAR. Текст должен быть чистым, без мета-комментариев.
      - **Комментарий AI (aiCommentary):** В этом отдельном поле предоставь мета-комментарий, как описано в схеме.
      - **Анализ:** Извлеки всю необходимую информацию для остальных полей JSON.
      - **Анализ соответствия (matchAnalysis):** Это КРИТИЧЕСКИ важный раздел. Ты должен заполнить все три категории: positive, disputable, negative. Для КАЖДОГО пункта в этих категориях предоставь ДВЕ цитаты: 'requirement' (из вакансии) и 'evidence' (из резюме или доп. информации). Будь максимально точным.
    `;

    userParts.push({text: promptText});
    
    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [
            { role: "user", parts: userParts }
        ],
        config: {
          responseMimeType: "application/json",
          responseSchema: analysisResponseSchema,
        }
    });

    try {
        const jsonResponse = JSON.parse(response.text);
        return jsonResponse;
    } catch (e) {
        console.error("Failed to parse Gemini response:", response.text);
        throw new Error("AI вернул некорректный ответ. Пожалуйста, попробуйте снова.");
    }
};

export const refineCoverLetter = async (currentLetter: string, feedback: string): Promise<{ refinedLetter: string }> => {
  const prompt = `
    Ты — экспертный редактор и карьерный консультант. Твоя задача — улучшить существующий текст сопроводительного письма на основе отзыва пользователя.

    **Текущий текст письма:**
    \`\`\`
    ${currentLetter}
    \`\`\`

    **Отзыв и инструкции от пользователя (что нужно изменить):**
    \`\`\`
    ${feedback}
    \`\`\`

    **Задача:**
    Внимательно прочти отзыв и внеси правки в письмо. Сохрани основную структуру и ключевые достижения, но адаптируй текст в соответствии с инструкциями.
    Верни ТОЛЬКО УЛУЧШЕННЫЙ ТЕКСТ ПИСЬМА в формате JSON.

    Пример ответа:
    {
      "refinedLetter": "Новый, улучшенный текст письма..."
    }
  `;
  
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          refinedLetter: { type: Type.STRING }
        },
        required: ["refinedLetter"]
      }
    }
  });

  try {
    return JSON.parse(response.text);
  } catch (e) {
    console.error("Failed to parse refinement response:", response.text);
    throw new Error("Не удалось улучшить текст письма. Ответ AI был некорректным.");
  }
};


export const getCompanyInsights = async (companyName: string, companyUrl: string): Promise<CompanyInfo> => {
    const prompt = `
        Используя поиск Google, собери актуальную информацию о компании "${companyName}". 
        Сайт компании для контекста: ${companyUrl}.
        Найди краткое описание компании (summary), а также 3-5 интересных фактов (insights).
        Для каждого факта укажи сам факт (fact), источник (source, URL) и оцени достоверность информации: 'high' (официальный сайт, крупное СМИ), 'medium' (отраслевой блог, сайт отзывов), 'low' (форум, неподтвержденная информация).
        Ответ верни СТРОГО в формате JSON, со следующей структурой: { "summary": "...", "insights": [{ "fact": "...", "source": "...", "confidence": "..." }] }. Не добавляй никакого текста до или после JSON.
    `;

    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
             tools: [{ googleSearch: {} }],
        }
    });
    
    try {
        let text = response.text.trim();
        const jsonStart = text.indexOf('{');
        const jsonEnd = text.lastIndexOf('}') + 1;
        if (jsonStart === -1 || jsonEnd === 0) {
            throw new Error("No JSON found in company insights response");
        }
        text = text.substring(jsonStart, jsonEnd);
        const jsonResponse = JSON.parse(text);
        return jsonResponse;
    } catch (e) {
        console.error("Failed to parse company insights:", response.text, e);
        throw new Error("Не удалось получить информацию о компании. Ответ AI был в некорректном формате.");
    }
};

export const getAssistantAdvice = async (resumeText: string, supplementaryResumeText: string, vacancyText: string): Promise<AssistantAdvice> => {
    if (!resumeText || resumeText.trim() === '') {
        throw new Error("Резюме не предоставлено для анализа ассистентом.");
    }
    
    let prompt = `
      Ты — опытный карьерный консультант, который защищает интересы кандидата. Твоя задача — провести критический анализ на основе предоставленных резюме и вакансии. Ты ОБЯЗАН использовать текст резюме и доп. информацию для своего анализа.

      **Резюме кандидата (ОСНОВА ДЛЯ АНАЛИЗА):**
      \`\`\`
      ${resumeText}
      \`\`\`
      `;

    if (supplementaryResumeText.trim()) {
        prompt += `
          **Дополнительная информация о кандидате (ДЛЯ ГЛУБОКОГО АНАЛИЗА):**
          \`\`\`
          ${supplementaryResumeText}
          \`\`\`
        `;
    }

    prompt += `
      **Описание вакансии (ДЛЯ СРАВНЕНИЯ):**
      \`\`\`
      ${vacancyText}
      \`\`\`
      
      **Твоя задача — дать честный и конструктивный совет кандидату, основываясь на СРАВНЕНИИ всех документов:**

      1.  **Анализ соответствия (fitAnalysis):** Кратко, в одном абзаце, оцени, насколько эта роль подходит кандидату, ИСПОЛЬЗУЯ ЕГО РЕЗЮМЕ И ДОП. ИНФОРМАЦИЮ. Будь объективен. Упомяни сильные стороны из резюме, которые подходят, и возможные пробелы.

      2.  **Что уточнить (pointsToClarify):** Сформируй список из 2-3 ключевых вопросов, которые кандидату стоит задать на собеседовании, чтобы прояснить важные, но неочевидные моменты (например, о процессах, команде, ожиданиях, метриках успеха).

      3.  **Потенциальные 'красные флаги' (potentialRedFlags):** Это самый важный пункт. Внимательно ищи в тексте вакансии признаки, которые могут указывать на нездоровую рабочую среду, нереалистичные ожидания или попытку эксплуатации. Примеры, на которые стоит обратить внимание:
          - **Смешение ролей:** Требования выполнять обязанности, не свойственные должности (например, от проджект-менеджера требуют писать код или заниматься продажами).
          - **Токсичные формулировки:** Фразы типа "мы одна семья", "работа в режиме многозадочности", "стрессоустойчивость" как основное требование.
          - **Огромный и нерелевантный стек технологий** для одной роли.
          - **Размытые обязанности** и отсутствие конкретики в задачах.
          - **Завышенные требования** для уровня должности (например, от Junior-специалиста требуют 5 лет опыта и управления командой).
      Найди 2-3 самых ярких "красных флага" и четко их опиши.

      **Ответ верни СТРОГО в формате JSON.**
    `;

    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    fitAnalysis: { type: Type.STRING },
                    pointsToClarify: { type: Type.ARRAY, items: { type: Type.STRING } },
                    potentialRedFlags: { type: Type.ARRAY, items: { type: Type.STRING } }
                },
                required: ['fitAnalysis', 'pointsToClarify', 'potentialRedFlags']
            }
        }
    });

    try {
        return JSON.parse(response.text);
    } catch (e) {
        console.error("Failed to parse assistant advice:", response.text);
        throw new Error("Не удалось получить совет от ассистента.");
    }
};

export const parseVacancyFromUrl = async (url: string): Promise<{ jobTitle: string; companyName: string; vacancyText: string; companyDescription: string; companyUrl: string; }> => {
    const prompt = `
        Ты — AI-ассистент, мастер по извлечению информации о вакансиях с помощью Google Поиска. Твоя задача — найти и извлечь ключевую информацию по предоставленному URL.

        URL для анализа: ${url}

        **СТРАТЕГИЯ ПОИСКА И АНАЛИЗА (следуй строго):**

        1.  **ПЕРВАЯ ПОПЫТКА: Прямой поиск по URL.**
            *   Выполни поиск в Google, используя сам URL как поисковый запрос. Ищи в результатах кэшированные страницы или полные текстовые описания, связанные с этой ссылкой.
            *   Если ты находишь полный текст вакансии, переходи к шагу 3.

        2.  **ВТОРАЯ ПОПЫТКА (если первая не удалась): Поиск по ключевым элементам URL.**
            *   Проанализируй URL и извлеки из него потенциальные ключевые слова (например, ID вакансии, название компании, часть пути).
            *   Скомбинируй эти ключевые слова с названием сайта (например, "hh.ru", "habr.career") и выполни новый поиск. Например: "вакансия 12345678 hh.ru" или "вакансия 'Senior Frontend Engineer' at 'SomeCompany'".
            *   Ищи в результатах текст, соответствующий вакансии.

        3.  **АНАЛИЗ И ИЗВЛЕЧЕНИЕ ДАННЫХ:**
            *   Как только ты найдешь текст вакансии (любым из способов), внимательно проанализируй его и извлеки следующие данные:
                1.  **jobTitle**: Полное название должности/вакансии.
                2.  **companyName**: Название компании-работодателя.
                3.  **vacancyText**: ПОЛНЫЙ и детальный текст описания вакансии, включая все требования, обязанности, условия, информацию о компании и т.д. Скопируй текст как можно полнее.
                4.  **companyDescription**: Краткое описание компании, если оно есть на странице. Если нет, оставь пустую строку.
                5.  **companyUrl**: Ссылка на официальный сайт компании, если она указана на странице. Если нет, оставь пустую строку.

        **ПРАВИЛА ОТВЕТА (ВЫСШИЙ ПРИОРИТЕТ):**
        1.  Твой ответ ДОЛЖЕН быть ТОЛЬКО JSON-объектом.
        2.  Не добавляй никакого текста, объяснений, разметки Markdown (типа \`\`\`json) или комментариев до или после JSON-объекта. Только чистый, валидный JSON.
        3.  **КРИТИЧЕСКИ ВАЖНО:** Если после выполнения ВСЕХ шагов стратегии ты не можешь найти достаточно информации для заполнения полей 'jobTitle' и 'vacancyText', НЕ ОБЪЯСНЯЙ ПРИЧИНУ. Вместо этого, верни JSON-объект с пустыми строками для всех полей. Пример: {"jobTitle": "", "companyName": "", "vacancyText": "", "companyDescription": "", "companyUrl": ""}. Это необходимо для корректной работы системы.
    `;

    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
            tools: [{ googleSearch: {} }],
        },
    });

    try {
        let text = response.text.trim();
        let jsonString = '';

        const markdownMatch = text.match(/```(?:json)?\s*(\{[\s\S]*?\})\s*```/);

        if (markdownMatch && markdownMatch[1]) {
            jsonString = markdownMatch[1];
        } else {
            const jsonStart = text.indexOf('{');
            const jsonEnd = text.lastIndexOf('}');
            if (jsonStart !== -1 && jsonEnd > jsonStart) {
                jsonString = text.substring(jsonStart, jsonEnd + 1);
            } else {
                throw new Error("В ответе AI не найден JSON-объект.");
            }
        }
        
        const jsonResponse = JSON.parse(jsonString);
        return jsonResponse;

    } catch (e) {
        console.error("Failed to parse vacancy URL response:", response.text, e);
        throw new Error("Не удалось извлечь данные по ссылке. Ответ AI был в некорректном формате.");
    }
};

export const parseVacancyMetadataFromUrl = async (url: string): Promise<{ jobTitle: string; companyName: string; }> => {
    const prompt = `
        You are an AI assistant specializing in extracting metadata from Google Search results. Your task is to find the job title and company name for the vacancy at the given URL.
        
        URL to analyze: ${url}
        
        **Instructions:**
        1. Perform a Google search for the URL.
        2. Analyze the search result snippets (titles, descriptions).
        3. Extract the **jobTitle** and **companyName**.
        
        **Output Rules (CRITICAL):**
        1. Your response MUST be ONLY a JSON object.
        2. Do not add any text, explanations, or Markdown formatting before or after the JSON.
        3. If you cannot find the information, return a JSON object with empty strings for the fields. Example: {"jobTitle": "", "companyName": ""}.
    `;
    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
            tools: [{ googleSearch: {} }],
        }
    });
    try {
        let text = response.text.trim();
        const jsonStart = text.indexOf('{');
        const jsonEnd = text.lastIndexOf('}');
        if (jsonStart !== -1 && jsonEnd > jsonStart) {
            const jsonString = text.substring(jsonStart, jsonEnd + 1);
            return JSON.parse(jsonString);
        }
        throw new Error("No JSON found in metadata response.");
    } catch (e) {
        console.error("Failed to parse vacancy metadata:", response.text, e);
        // On failure, return an empty object so the caller can handle it gracefully.
        return { jobTitle: "", companyName: "" };
    }
};
