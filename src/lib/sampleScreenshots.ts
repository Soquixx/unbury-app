/**
 * Generates 5 made-up sample screenshot PNG files locally on a canvas so users
 * can try the full OCR + rule classifier + swipe deck flow completely offline.
 */

interface SampleSpec {
  fileName: string;
  bg: string;
  ink: string;
  accent: string;
  kicker: string;
  headline: string;
  bodyLines: string[];
  highlightBox?: string;
}

const SAMPLE_SPECS: SampleSpec[] = [
  {
    fileName: 'sample-coupon.png',
    bg: '#FFFFFF',
    ink: '#141413',
    accent: '#E12F1D',
    kicker: 'BREW & BYTE ROASTERS',
    headline: 'Flat Rs 200 Off',
    bodyLines: [
      'Save on your next coffee bean order',
      'Minimum cart value Rs 499',
      'Apply at checkout:',
    ],
    highlightBox: 'COUPON CODE: SAVE200',
  },
  {
    fileName: 'sample-deadline.png',
    bg: '#FAF7F2',
    ink: '#141413',
    accent: '#E12F1D',
    kicker: 'UTILITY BILL REMINDER',
    headline: 'Electricity Bill Due',
    bodyLines: [
      'Amount payable: Rs 1,420',
      'Due date: 12/01/2027',
      'Pay before 12 Jan 2027 to avoid',
      'late payment charges.',
    ],
  },
  {
    fileName: 'sample-event.png',
    bg: '#FFFFFF',
    ink: '#141413',
    accent: '#E12F1D',
    kicker: 'LISTENING SESSION',
    headline: 'Indie Vinyl Meetup',
    bodyLines: [
      'Date: Jan 12th, 7:30 PM',
      'Tickets available at the door',
      'Venue: Courtyard Hall, Church Street',
    ],
  },
  {
    fileName: 'sample-place.png',
    bg: '#FFFFFF',
    ink: '#141413',
    accent: '#E12F1D',
    kicker: 'BOOKMARKED PLACE',
    headline: 'Paperback & Chai Cafe',
    bodyLines: [
      '12th Main Road, Indiranagar',
      'Bengaluru 560 038',
      'Open now until 10:00 PM',
      'Directions · Reviews',
    ],
  },
  {
    fileName: 'sample-check.png',
    bg: '#F4F1EA',
    ink: '#141413',
    accent: '#55524A',
    kicker: 'QUICK NOTE',
    headline: 'Ask Meera about the mug',
    bodyLines: [
      'The blue ceramic one from the',
      'pottery stall we liked.',
      'Check if she got a spare.',
    ],
  },
];

function renderSampleToBlob(spec: SampleSpec): Promise<Blob> {
  const width = 900;
  const height = 1100;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    return Promise.reject(new Error('Canvas unavailable'));
  }

  // Clean high-contrast light background for crisp OCR demo
  ctx.fillStyle = spec.bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle top bar mock (no status clutter)
  ctx.fillStyle = spec.accent;
  ctx.fillRect(0, 0, width, 18);

  // Outer card frame
  ctx.strokeStyle = '#141413';
  ctx.lineWidth = 4;
  ctx.strokeRect(56, 86, width - 112, height - 172);

  // Kicker
  ctx.fillStyle = spec.accent;
  ctx.font = 'bold 34px system-ui, -apple-system, sans-serif';
  ctx.textBaseline = 'top';
  ctx.fillText(spec.kicker, 110, 160);

  // Divider
  ctx.strokeStyle = '#CFC7B8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(110, 224);
  ctx.lineTo(width - 110, 224);
  ctx.stroke();

  // Headline
  ctx.fillStyle = spec.ink;
  ctx.font = 'bold 64px system-ui, -apple-system, sans-serif';
  ctx.fillText(spec.headline, 110, 276);

  // Body lines
  ctx.font = 'normal 42px system-ui, -apple-system, sans-serif';
  let y = 398;
  for (const line of spec.bodyLines) {
    ctx.fillStyle = '#2B2A27';
    ctx.fillText(line, 110, y);
    y += 72;
  }

  // Optional coupon highlight box
  if (spec.highlightBox) {
    ctx.strokeStyle = '#141413';
    ctx.lineWidth = 5;
    ctx.setLineDash([16, 10]);
    ctx.strokeRect(110, y + 36, width - 220, 130);
    ctx.setLineDash([]);

    ctx.fillStyle = '#EFEAE0';
    ctx.fillRect(114, y + 40, width - 228, 122);

    ctx.fillStyle = '#141413';
    ctx.font = 'bold 46px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(spec.highlightBox, width / 2, y + 76);
    ctx.textAlign = 'left';
  }

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error(`Failed to render ${spec.fileName}`));
    }, 'image/png');
  });
}

export async function generateSampleScreenshotFiles(): Promise<File[]> {
  const files: File[] = [];
  for (const spec of SAMPLE_SPECS) {
    const blob = await renderSampleToBlob(spec);
    files.push(new File([blob], spec.fileName, { type: 'image/png' }));
  }
  return files;
}
