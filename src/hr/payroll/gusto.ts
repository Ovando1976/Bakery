export function gustoTimesheetsCSV(
  rows: {
    empId: string;
    name: string;
    date: string;
    hours: number;
    overtime: number;
  }[]
) {
  const headers = [
    "Employee ID",
    "Employee Name",
    "Date",
    "Hours",
    "Overtime Hours",
  ];
  const body = rows.map((r) =>
    [r.empId, r.name, r.date, r.hours.toFixed(2), r.overtime.toFixed(2)].join(
      ","
    )
  );
  return [headers.join(","), ...body].join("\n");
}
