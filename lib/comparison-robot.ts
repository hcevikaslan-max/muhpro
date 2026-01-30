export interface StatementLine {
  date: string;
  description: string;
  documentNo: string;
  debit: number;
  credit: number;
  balance: number;
}

export interface ComparisonResult {
  matched: StatementLine[];
  mismatched: {
    myLine?: StatementLine;
    theirLine?: StatementLine;
    reason: string;
  }[];
  summary: {
    myTotalDebit: number;
    myTotalCredit: number;
    theirTotalDebit: number;
    theirTotalCredit: number;
    difference: number;
  };
}

export const runComparisonRobot = (myLedger: StatementLine[], theirStatement: StatementLine[]): ComparisonResult => {
  const matched: StatementLine[] = [];
  const mismatched: { myLine?: StatementLine; theirLine?: StatementLine; reason: string }[] = [];

  // Clone to track matches
  let remainingTheirStatement = [...theirStatement];

  const parseDate = (val: string): Date | null => {
      if (!val) return null;
      // Try DD.MM.YYYY
      const parts = val.trim().split('.');
      if (parts.length === 3) return new Date(parseInt(parts[2]), parseInt(parts[1]) - 1, parseInt(parts[0]));
      // Try YYYY-MM-DD or other
      const d = new Date(val);
      return isNaN(d.getTime()) ? null : d;
  };

  myLedger.forEach((myLine) => {
    // Find a matching line in their statement
    // My Debit should be Their Credit, and vice versa
    const matchIndex = remainingTheirStatement.findIndex((theirLine) => {
      // Amount match with tolerance
      const isAmountMatch = Math.abs(myLine.debit - theirLine.credit) < 0.05 && Math.abs(myLine.credit - theirLine.debit) < 0.05;
      
      if (!isAmountMatch) return false;

      // Date match (flexible)
      const d1 = parseDate(myLine.date);
      const d2 = parseDate(theirLine.date);
      
      if (d1 && d2) {
          const diffTime = Math.abs(d1.getTime() - d2.getTime());
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
          return diffDays <= 4; // 4 days tolerance
      }
      
      // Fallback strict string match if dates invalid
      return myLine.date === theirLine.date;
    });

    if (matchIndex !== -1) {
      matched.push(myLine);
      remainingTheirStatement.splice(matchIndex, 1);
    } else {
      mismatched.push({ myLine, reason: "Kendi kayıtlarımda var, karşı tarafta yok veya tutar/tarih hatalı." });
    }
  });

  // Remaining lines in their statement are those we don't have
  remainingTheirStatement.forEach((theirLine) => {
    mismatched.push({ theirLine, reason: "Karşı tarafta var, kendi kayıtlarımda yok." });
  });

  const myTotalDebit = myLedger.reduce((sum, l) => sum + (Number(l.debit) || 0), 0);
  const myTotalCredit = myLedger.reduce((sum, l) => sum + (Number(l.credit) || 0), 0);
  const theirTotalDebit = theirStatement.reduce((sum, l) => sum + (Number(l.debit) || 0), 0);
  const theirTotalCredit = theirStatement.reduce((sum, l) => sum + (Number(l.credit) || 0), 0);

  const myBalance = myTotalDebit - myTotalCredit;
  const theirBalance = theirTotalCredit - theirTotalDebit; // Inverse for comparison

  return {
    matched,
    mismatched,
    summary: {
      myTotalDebit,
      myTotalCredit,
      theirTotalDebit,
      theirTotalCredit,
      difference: myBalance - theirBalance,
    },
  };
};
