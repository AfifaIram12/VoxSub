export const MOCK_TRANSCRIPT_RESULT = {
  jobId: 'demo-job-9842',
  filename: 'sample-tech-keynote.mp3',
  fileSize: '18.4 MB',
  duration: '02:45',
  language: 'English (auto-detected 98.4%)',
  engine: 'Whisper (Base) - Local CPU',
  processedAt: '2026-10-09 14:10',
  isMockData: true,
  fullText: `Welcome everyone to today's product briefing on VoxSub. In this demo session, we are demonstrating how local automatic speech recognition can transform audio and video files into structured transcripts and subtitle files. VoxSub runs entirely on your local machine using OpenAI Whisper models, ensuring complete privacy and zero data leakage to external third-party services. Notice how timestamps are automatically matched to each phrase segment so you can export clean SRT or VTT files directly for your videos.`,
  segments: [
    { id: 1, start: 0.00, end: 4.50, text: "Welcome everyone to today's product briefing on VoxSub." },
    { id: 2, start: 4.80, end: 11.20, text: "In this demo session, we are demonstrating how local automatic speech recognition can transform audio and video files." },
    { id: 3, start: 11.60, end: 16.90, text: "VoxSub generates structured transcripts and subtitle files with high precision." },
    { id: 4, start: 17.20, end: 24.10, text: "VoxSub runs entirely on your local machine using OpenAI Whisper models, ensuring complete privacy." },
    { id: 5, start: 24.50, end: 30.80, text: "No data is leaked to external third-party servers during the transcription process." },
    { id: 6, start: 31.00, end: 37.40, text: "Notice how timestamps are automatically matched to each phrase segment." },
    { id: 7, start: 37.80, end: 42.50, text: "You can export clean SRT or VTT files directly for your videos." }
  ]
};

export const MOCK_RECENT_JOBS = [
  {
    id: 'job-001',
    filename: 'podcast_episode_12.mp3',
    fileSize: '34.2 MB',
    duration: '14:20',
    date: '2026-10-08 18:30',
    language: 'English',
    model: 'Base',
    status: 'Completed',
    isMock: true
  },
  {
    id: 'job-002',
    filename: 'quarterly_allhands_video.mp4',
    fileSize: '142.8 MB',
    duration: '42:15',
    date: '2026-10-07 11:15',
    language: 'English',
    model: 'Small',
    status: 'Completed',
    isMock: true
  },
  {
    id: 'job-003',
    filename: 'interview_french_clip.m4a',
    fileSize: '8.5 MB',
    duration: '03:10',
    date: '2026-10-06 09:45',
    language: 'French',
    model: 'Tiny',
    status: 'Completed',
    isMock: true
  }
];

export const MOCK_STATS = {
  totalJobs: 12,
  totalHours: '4.2 hrs',
  avgSpeed: '1.4x Real-time',
  isMock: true
};
