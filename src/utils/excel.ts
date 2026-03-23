import * as XLSX from 'xlsx';
import { DayPlan, TripItem } from '../types';

export const downloadExcelTemplate = () => {
  const rows = [
    ['Date', 'Time', 'Item', 'Type', 'Notes', 'Google Map Link'],
    ['10 Apr 2026', '9:00 AM', 'Hotel Check-in', 'Accommodation', 'King room, late checkout arranged', ''],
    ['11 Apr 2026', '9:00 AM', 'Hotel (Night 2)', 'Accommodation', '', ''],
    ['', '', '', '', '', ''],
    ['10 Apr 2026', '11:00 AM', 'Visit Eiffel Tower', 'Activity', 'Book tickets in advance', 'https://maps.google.com/?q=Eiffel+Tower'],
    ['10 Apr 2026', '1:00 PM', 'Lunch at Le Comptoir', 'Food', 'Famous bistro', ''],
    ['10 Apr 2026', '3:00 PM', 'Louvre Museum', 'Activity', 'Closed on Tuesdays', 'https://maps.google.com/?q=Louvre+Museum'],
    ['11 Apr 2026', '10:00 AM', 'Montmartre Walk', 'Activity', 'Wear comfortable shoes', ''],
    ['11 Apr 2026', '7:00 PM', 'Train to Lyon', 'Travel', 'Platform 3', ''],
  ];

  const csv = rows
    .map(row =>
      row.map(cell => (cell.includes(',') || cell.includes('"') ? `"${cell.replace(/"/g, '""')}"` : cell)).join(',')
    )
    .join('\n');

  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'Trip_Planning_Template.csv';
  a.click();
  URL.revokeObjectURL(url);
};

export const parseTripFile = async (file: File): Promise<DayPlan[]> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        const workbook = XLSX.read(data, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet) as any[];

        const dayMap: Record<string, DayPlan> = {};

        jsonData.forEach((row, index) => {
          const date = row['Date'] || row['date'];
          const time = row['Time'] || row['time'] || '00:00';
          const type = (row['Type'] || row['type'] || 'activity').toLowerCase() as TripItem['type'];
          const activity = row['Activity'] || row['activity'] || 'Untitled Activity';
          const location = row['Location'] || row['location'] || '';
          const mapLink = row['Google Maps Link'] || row['google maps link'] || '';
          const notes = row['Notes'] || row['notes'] || '';

          if (!date) return;

          if (!dayMap[date]) {
            dayMap[date] = {
              id: `day-${date}`,
              date: date,
              items: []
            };
          }

          dayMap[date].items.push({
            id: `imported-${index}`,
            time,
            type,
            activity,
            location,
            mapLink,
            notes
          });
        });

        // Sort items by time within each day
        Object.values(dayMap).forEach(day => {
          day.items.sort((a, b) => a.time.localeCompare(b.time));
        });

        // Sort days by date
        const sortedDays = Object.values(dayMap).sort((a, b) => a.date.localeCompare(b.date));
        resolve(sortedDays);
      } catch (error) {
        reject(error);
      }
    };
    reader.onerror = (error) => reject(error);
    reader.readAsBinaryString(file);
  });
};
