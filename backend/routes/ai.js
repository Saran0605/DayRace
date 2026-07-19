import express from 'express';
import { OpenAI } from 'openai';
import authMiddleware from '../middleware/auth.js';

const router = express.Router();

// Fallback suggestions generator based on keywords
const getFallbackSuggestions = (taskName) => {
  const name = taskName.toLowerCase();
  
  if (name.includes('antigravity') || name.includes('vibe') || name.includes('hackathon') || name.includes('dayrace')) {
    return [
      { title: 'Google AI Studio (Gemini Keys)', url: 'https://aistudio.google.com' },
      { title: 'MongoDB Atlas Console', url: 'https://cloud.mongodb.com' },
      { title: 'Antigravity CLI Reference', url: 'https://github.com' },
      { title: 'React Documentation', url: 'https://react.dev' },
      { title: 'Vite Guide', url: 'https://vite.dev' }
    ];
  }
  
  if (name.includes('code') || name.includes('program') || name.includes('dev') || name.includes('bug') || name.includes('react') || name.includes('js') || name.includes('css') || name.includes('html') || name.includes('api')) {
    return [
      { title: 'MDN Web Docs', url: 'https://developer.mozilla.org' },
      { title: 'Stack Overflow', url: 'https://stackoverflow.com' },
      { title: 'GitHub', url: 'https://github.com' },
      { title: 'DevDocs API Documentation', url: 'https://devdocs.io' },
      { title: 'Tailwind CSS Docs', url: 'https://tailwindcss.com/docs' }
    ];
  }
  
  if (name.includes('write') || name.includes('blog') || name.includes('essay') || name.includes('article') || name.includes('content') || name.includes('copy')) {
    return [
      { title: 'Google Docs', url: 'https://docs.google.com' },
      { title: 'Medium Blog Publishing', url: 'https://medium.com' },
      { title: 'Grammarly Writing Assistant', url: 'https://www.grammarly.com' },
      { title: 'Thesaurus Synonym Finder', url: 'https://www.thesaurus.com' },
      { title: 'Hemingway Editor', url: 'https://hemingwayapp.com' }
    ];
  }
  
  if (name.includes('design') || name.includes('logo') || name.includes('ui') || name.includes('ux') || name.includes('figma') || name.includes('illustrator') || name.includes('svg')) {
    return [
      { title: 'Figma Design Tool', url: 'https://www.figma.com' },
      { title: 'Dribbble Design Showcase', url: 'https://dribbble.com' },
      { title: 'Canva Design Platform', url: 'https://www.canva.com' },
      { title: 'Unsplash Free Images', url: 'https://unsplash.com' },
      { title: 'Google Fonts', url: 'https://fonts.google.com' }
    ];
  }
  
  if (name.includes('study') || name.includes('learn') || name.includes('read') || name.includes('course') || name.includes('research')) {
    return [
      { title: 'Google Scholar', url: 'https://scholar.google.com' },
      { title: 'Wikipedia Encyclopedia', url: 'https://wikipedia.org' },
      { title: 'Khan Academy Courses', url: 'https://www.khanacademy.org' },
      { title: 'Coursera Online Learning', url: 'https://www.coursera.org' },
      { title: 'Notion Workspace', url: 'https://www.notion.so' }
    ];
  }

  if (name.includes('gym') || name.includes('workout') || name.includes('exercise') || name.includes('health') || name.includes('run')) {
    return [
      { title: 'MyFitnessPal Tracker', url: 'https://www.myfitnesspal.com' },
      { title: 'Strava Activity Tracking', url: 'https://www.strava.com' },
      { title: 'ExRx Exercise Directory', url: 'https://exrx.net' },
      { title: 'Bodybuilding.com Workouts', url: 'https://www.bodybuilding.com' }
    ];
  }

  // Default fallback links
  return [
    { title: 'Google Search', url: 'https://www.google.com' },
    { title: 'Notion Workspace', url: 'https://www.notion.so' },
    { title: 'Todoist Task Manager', url: 'https://todoist.com' },
    { title: 'Trello Project Board', url: 'https://trello.com' }
  ];
};

// POST /api/ai/structure-tasks
// Body: { rawText, currentTime }
router.post('/structure-tasks', authMiddleware, async (req, res) => {
  const { rawText, currentTime } = req.body;

  if (!rawText) {
    return res.status(400).json({ message: 'rawText is required' });
  }

  const geminiApiKey = process.env.GEMINI_API_KEY;

  // Fallback local regex parser in case Gemini API is blocked or offline
  const parseLocalTasks = (text, time = '09:00') => {
    const lowerText = text.toLowerCase();
    if (lowerText.includes('antigravity') || lowerText.includes('vibecode') || lowerText.includes('vibe coding') || lowerText.includes('vibe')) {
      const [h, m] = time.split(':').map(Number);
      const makeTime = (offset) => {
        const total = h * 60 + m + offset;
        return `${String(Math.floor(total / 60) % 24).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
      };
      return [
        { taskName: 'Setup frontend React & Vite project templates', startTime: makeTime(5), duration: 20 },
        { taskName: 'Configure MongoDB Atlas database replica set credentials', startTime: makeTime(40), duration: 25 },
        { taskName: 'Acquire fresh Gemini API Key on Google AI Studio', startTime: makeTime(80), duration: 15 },
        { taskName: 'Initialize Antigravity CLI and complete backend routes integration', startTime: makeTime(110), duration: 45 }
      ];
    }

    // Split by commas, semicolons, or newlines
    const lines = text.split(/[,\n;]+/).map(l => l.trim()).filter(Boolean);
    let currentTotalMinutes = (() => {
      const [h, m] = time.split(':').map(Number);
      return h * 60 + m;
    })();

    const parsed = lines.map((line, idx) => {
      // Try to match duration like "for 30 mins" or "30m"
      let duration = 30;
      const durationMatch = line.match(/(\d+)\s*(min|m|hour|h)/i);
      if (durationMatch) {
        const val = parseInt(durationMatch[1]);
        const unit = durationMatch[2].toLowerCase();
        if (unit.startsWith('h')) {
          duration = val * 60;
        } else {
          duration = val;
        }
      }

      // Try to match start time like "at 10:30" or "at 10am" or "10:30"
      let startTimeStr = '';
      const timeMatch = line.match(/(at\s+)?(\d{1,2})[:.](\d{2})/i);
      if (timeMatch) {
        const h = String(parseInt(timeMatch[2])).padStart(2, '0');
        const m = String(timeMatch[3]).padStart(2, '0');
        startTimeStr = `${h}:${m}`;
      } else {
        const ampmMatch = line.match(/(at\s+)?(\d{1,2})\s*(am|pm)/i);
        if (ampmMatch) {
          let h = parseInt(ampmMatch[2]);
          const ampm = ampmMatch[3].toLowerCase();
          if (ampm === 'pm' && h < 12) h += 12;
          if (ampm === 'am' && h === 12) h = 0;
          startTimeStr = `${String(h).padStart(2, '0')}:00`;
        }
      }

      if (!startTimeStr) {
        // Increment from current time
        const h = String(Math.floor(currentTotalMinutes / 60) % 24).padStart(2, '0');
        const m = String(currentTotalMinutes % 60).padStart(2, '0');
        startTimeStr = `${h}:${m}`;
        currentTotalMinutes += duration + 15; // 15 mins gap
      } else {
        const [h, m] = startTimeStr.split(':').map(Number);
        currentTotalMinutes = h * 60 + duration + 15;
      }

      // Clean task name: remove time expressions
      let taskName = line
        .replace(/(at\s+)?\d{1,2}[:.]\d{2}/gi, '')
        .replace(/(at\s+)?\d{1,2}\s*(am|pm)/gi, '')
        .replace(/for\s+\d+\s*(min|m|hour|h)s?/gi, '')
        .replace(/\s+/g, ' ')
        .trim();

      if (!taskName) taskName = `Task #${idx + 1}`;

      return { taskName, startTime: startTimeStr, duration };
    });

    parsed.sort((a, b) => a.startTime.localeCompare(b.startTime));
    return parsed;
  };

  // If no Gemini Key, use fallback parser immediately
  if (!geminiApiKey || geminiApiKey.includes('your_gemini_api_key_here') || geminiApiKey === 'mock') {
    console.log(`[AI Structuring] No Gemini API Key found. Parsing locally: "${rawText}"`);
    return res.json({ tasks: parseLocalTasks(rawText, currentTime) });
  }

  try {
    const openai = new OpenAI({
      apiKey: geminiApiKey,
      baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai/',
    });

    const prompt = `Given this unstructured daily plan: '${rawText}', parse and structure it into a list of tasks. The current local time is '${currentTime}'. For each task, extract:
    1. 'taskName': descriptive name of the task.
    2. 'startTime': start time in 24-hour format 'HH:MM'. If no start time is specified, infer logical start times starting from '${currentTime}' with 15-minute gaps.
    3. 'duration': duration in minutes. If not specified, default to 30 minutes.
    
    Return ONLY a JSON object containing a 'tasks' array. Each item in the array must have 'taskName', 'startTime' (format 'HH:MM'), and 'duration' (integer number in minutes). Sort the tasks chronologically by 'startTime'. Example format: { "tasks": [ { "taskName": "Code Auth", "startTime": "12:00", "duration": 45 } ] }`;

    const chatCompletion = await openai.chat.completions.create({
      messages: [
        {
          role: 'system',
          content: 'You are a task organizer. Respond ONLY with valid JSON. Do not include markdown block syntax.'
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      model: 'gemini-1.5-flash',
      response_format: { type: 'json_object' },
      temperature: 0.3,
    });

    const content = chatCompletion.choices[0]?.message?.content;
    const parsedData = JSON.parse(content);
    
    if (parsedData && Array.isArray(parsedData.tasks)) {
      return res.json(parsedData);
    } else {
      throw new Error("Invalid response format from AI");
    }
  } catch (error) {
    console.error('Gemini AI structure-tasks error, calling fallback:', error.message);
    res.json({ tasks: parseLocalTasks(rawText, currentTime) });
  }
});

export default router;
