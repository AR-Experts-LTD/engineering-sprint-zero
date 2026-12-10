import { PrismaClient, type Priority, type Role, type Status } from '@prisma/client';
import { hashPassword } from '../src/passwords.js';

const db = new PrismaClient();
const accounts: [string, string, string, Role][] = [
  ['alix', 'Alix Rowan', 'employee', 'EMPLOYEE'],
  ['iman', 'Iman Vale', 'employee2', 'EMPLOYEE'],
  ['noor', 'Noor Beck', 'employee3', 'EMPLOYEE'],
  ['mika', 'Mika Lane', 'agent', 'AGENT'],
  ['cleo', 'Cleo Hart', 'agent2', 'AGENT'],
  ['remy', 'Remy Ash', 'admin', 'ADMIN']
];

type SeedTicket = [number, string, string, string, Priority, Status, string?];
const tickets: SeedTicket[] = [
  [1042, 'Printer offline in the studio', 'The print station by the layout table shows offline. The team has a proof review this afternoon.', 'alix', 'HIGH', 'OPEN'],
  [1041, 'Guest screen loses its signal', 'The welcome display goes blank after the first slide. Its power indicator stays on.', 'iman', 'MEDIUM', 'OPEN'],
  [1040, 'Restore access to the field guide', 'I can see the project folder but the shared field guide opens in read-only mode.', 'alix', 'MEDIUM', 'IN_PROGRESS', 'mika'],
  [1039, 'Meeting room microphone cuts out', 'People joining the Willow room remotely only hear the first few words of each sentence.', 'noor', 'HIGH', 'IN_PROGRESS', 'cleo'],
  [1038, 'Order a headset for the intake desk', 'The foam pads on our spare headset are worn. A replacement would help with the next rotation.', 'iman', 'LOW', 'OPEN'],
  [1037, 'Calendar shows the wrong time zone', 'Events created on my phone appear an hour late on my laptop.', 'alix', 'LOW', 'RESOLVED', 'mika'],
  [1036, 'Shared scanner drops the last page', 'Scanning a double-sided packet gives a file with the final page missing.', 'noor', 'MEDIUM', 'OPEN'],
  [1035, 'Connect a second monitor', 'My laptop detects both displays. The monitor on the right keeps showing a blank input.', 'alix', 'MEDIUM', 'OPEN'],
  [1034, 'Access to the workshop calendar', 'I am coordinating Friday workshops and need to reserve the training room.', 'iman', 'MEDIUM', 'IN_PROGRESS', 'cleo'],
  [1033, 'Laptop battery runs down overnight', 'The lid is closed when I leave, but the laptop needs charging each morning.', 'noor', 'LOW', 'OPEN'],
  [1032, 'Visitor Wi-Fi welcome page stalls', 'A visitor device joins the network, then waits indefinitely for the welcome page.', 'alix', 'HIGH', 'IN_PROGRESS', 'mika'],
  [1031, 'Replace a cracked charging cable', 'The spare cable at the shared desk has split near the plug. I have put it aside.', 'iman', 'MEDIUM', 'RESOLVED', 'cleo'],
  [1030, 'Update my desk extension', 'My extension still points to the old desk after our floor move.', 'alix', 'LOW', 'RESOLVED', 'mika'],
  [1029, 'Upload limit on the review folder', 'Our sample illustration exceeds the current upload limit for this project folder.', 'noor', 'MEDIUM', 'OPEN', 'cleo'],
  [1028, 'Set up captioning for a workshop', 'The organiser wants live captions on the room display for next week’s induction.', 'iman', 'LOW', 'IN_PROGRESS', 'mika'],
  [1027, 'Time sheets disappear from shortcuts', 'The time sheet shortcut is gone each time my profile restarts. Opening the file directly works.', 'alix', 'MEDIUM', 'OPEN'],
  [1026, 'Replace the edit suite keyboard', 'The space bar on the edit suite keyboard repeats after a single press.', 'noor', 'LOW', 'RESOLVED', 'cleo'],
  [1025, 'Workshop recording has no audio', 'There is a video track from yesterday’s induction but no sound after the introduction.', 'alix', 'HIGH', 'OPEN'],
  [1024, 'Shared folder shortcut points to archive', 'The team shortcut opens last season’s archive. The current folder is available by its full path.', 'iman', 'LOW', 'RESOLVED', 'mika'],
  [1023, 'Loan laptop for offsite review', 'I need a loan device for an offsite review while my usual machine is being serviced.', 'noor', 'MEDIUM', 'IN_PROGRESS', 'cleo']
];

try {
  await db.$transaction(async tx => {
    for (const [id, name, local, role] of accounts) {
      await tx.user.upsert({
        where: { id },
        update: {},
        create: { id, name, email: local + '@spruce.example', role, passwordHash: await hashPassword('Spruce-Desk-42') }
      });
    }
    const firstSeen = Date.UTC(2026, 9, 15, 13, 45);
    for (const [number, title, description, requesterId, priority, status, assigneeId] of tickets) {
      const id = 'SD-' + number;
      const createdAt = new Date(firstSeen - (1042 - number) * 181 * 60 * 1000);
      await tx.ticket.upsert({
        where: { id }, update: {},
        create: { id, title, description, requesterId, assigneeId, status, priority, createdAt, updatedAt: createdAt }
      });
    }
    const notes = [
      ['SD-1042', 'alix', 'The network light is steady. I have left the test page beside the machine.'],
      ['SD-1040', 'mika', 'I have checked your group membership and asked the folder owner to review the write permission.'],
      ['SD-1039', 'cleo', 'The room is booked for a ten-minute sound check tomorrow morning.'],
      ['SD-1037', 'alix', 'Both calendars now show the same start time. Thanks for checking.']
    ];
    for (const [ticketId, authorId, body] of notes) {
      const id = 'note-' + ticketId;
      await tx.comment.upsert({
        where: { id }, update: {},
        create: { id, ticketId, authorId, body, createdAt: new Date(firstSeen + 60 * 60 * 1000) }
      });
    }
  }, { timeout: 30000 });
  console.log('ServiceDesk demo records are ready.');
} finally {
  await db.$disconnect();
}
