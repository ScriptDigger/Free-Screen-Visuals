/* =====================================================================
   Free-Screen-Visuals — Video list
   ---------------------------------------------------------------------
   Add, remove or edit background videos here. No other file needs to
   change. Each entry:

     id          unique key (used to remember the user's choice)
     title       name shown in the Background panel
     youtube     a YouTube ID *or* any YouTube link
                 (watch?v=…, youtu.be/…, /embed/…, /live/…, /shorts/…)
     channel     channel name (optional)
     channelUrl  link used by the "Channel" toolbar button (optional —
                 falls back to the video page on YouTube)
     start       start time in seconds (optional)
     tags        short labels shown under the title (optional)
   ===================================================================== */

Data.embeded_links.push(
    {
        id: 'lofi-study',
        title: 'Lofi hip hop radio — beats to relax/study to',
        youtube: 'jfKfPfyJRdk',
        channel: 'Lofi Girl',
        channelUrl: 'https://www.youtube.com/@LofiGirl',
        tags: ['Live', 'Lofi']
    },
    {
        id: 'synthwave',
        title: 'Synthwave radio — beats to chill/game to',
        youtube: '4xDzrJKXOOY',
        channel: 'Lofi Girl',
        channelUrl: 'https://www.youtube.com/@LofiGirl',
        tags: ['Live', 'Synthwave']
    },
    {
        id: 'costa-rica-4k',
        title: 'Costa Rica in 4K',
        youtube: 'https://www.youtube.com/watch?v=LXb3EKWsInQ',
        channel: 'Jacob + Katie Schwarz',
        tags: ['Nature', '4K']
    }
);
