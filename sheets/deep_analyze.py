import openpyxl
from openpyxl.utils import get_column_letter
import re
import os

def analyze_sheet(file_path, sheet_name, f_out):
    f_out.write(f"\n{'='*80}\nAnalyzing File: {os.path.basename(file_path)}\nSheet: {sheet_name}\n{'='*80}\n")
    
    try:
        wb_formulas = openpyxl.load_workbook(file_path, data_only=False)
        ws_formulas = wb_formulas[sheet_name]
        wb_values = openpyxl.load_workbook(file_path, data_only=True)
        ws_values = wb_values[sheet_name]
    except Exception as e:
        f_out.write(f"Error loading sheet: {e}\n")
        return

    f_out.write(f"Max Row: {ws_formulas.max_row}, Max Col: {ws_formulas.max_column}\n")
    
    # Merged cells
    merged_ranges = [str(m) for m in ws_formulas.merged_cells.ranges]
    if merged_ranges:
        f_out.write(f"Merged Cells ({len(merged_ranges)}): {', '.join(merged_ranges)}\n")
    else:
        f_out.write("Merged Cells: None\n")
    
    # ALL rows data (not just headers) - we need complete picture
    f_out.write("\n--- ALL ROW DATA (formulas view) ---\n")
    for r in range(1, min(ws_formulas.max_row + 1, 60)):  # first 60 rows
        row_vals = []
        for c in range(1, ws_formulas.max_column + 1):
            val = ws_formulas.cell(r, c).value
            if val is not None:
                val_str = str(val).replace('\n', ' ').strip()
                row_vals.append(f"{get_column_letter(c)}{r}={val_str}")
        if row_vals:
            f_out.write(f"Row {r}: {' | '.join(row_vals)}\n")

    f_out.write("\n--- ALL ROW DATA (computed values view) ---\n")
    for r in range(1, min(ws_values.max_row + 1, 60)):
        row_vals = []
        for c in range(1, ws_values.max_column + 1):
            val = ws_values.cell(r, c).value
            if val is not None:
                val_str = str(val).replace('\n', ' ').strip()
                row_vals.append(f"{get_column_letter(c)}{r}={val_str}")
        if row_vals:
            f_out.write(f"Row {r}: {' | '.join(row_vals)}\n")
            
    # Collect ALL formulas
    f_out.write("\n--- ALL FORMULAS (every cell with a formula) ---\n")
    headers_dict = {}
    for r in range(1, min(5, ws_formulas.max_row + 1)):
        for c in range(1, ws_formulas.max_column + 1):
            val = ws_formulas.cell(r, c).value
            if val is not None:
                headers_dict[c] = str(val).replace('\n', ' ').strip()

    formula_count = 0
    formulas_by_col = {}
    
    for r in range(1, ws_formulas.max_row + 1):
        for c in range(1, ws_formulas.max_column + 1):
            cell = ws_formulas.cell(r, c)
            val = cell.value
            if val is not None and isinstance(val, str) and val.startswith('='):
                col_letter = get_column_letter(c)
                computed = ws_values.cell(r, c).value
                f_out.write(f"  {col_letter}{r} = {val}  (value: {computed})  [header: {headers_dict.get(c, 'N/A')}]\n")
                formula_count += 1
                
                # Also collect unique patterns
                pattern = re.sub(r'\d+', '[R]', str(val))
                if col_letter not in formulas_by_col:
                    formulas_by_col[col_letter] = {}
                if pattern not in formulas_by_col[col_letter]:
                    formulas_by_col[col_letter][pattern] = {
                        'example': val,
                        'cell': f"{col_letter}{r}",
                        'value': computed,
                        'header': headers_dict.get(c, f"Col {col_letter}")
                    }
    
    f_out.write(f"\nTotal formulas in this sheet: {formula_count}\n")
    
    f_out.write("\n--- UNIQUE FORMULA PATTERNS BY COLUMN ---\n")
    if not formulas_by_col:
        f_out.write("No formulas found.\n")
    else:
        for col in sorted(formulas_by_col.keys()):
            patterns = formulas_by_col[col]
            f_out.write(f"\nColumn {col} ({headers_dict.get(ord(col)-64 if len(col)==1 else 0, 'N/A')}):\n")
            for pat, info in patterns.items():
                f_out.write(f"  Pattern: {pat}\n")
                f_out.write(f"  Example: {info['cell']} = {info['example']} => {info['value']}\n")

    # Data validation
    f_out.write("\n--- DATA VALIDATIONS ---\n")
    if ws_formulas.data_validations and ws_formulas.data_validations.dataValidation:
        for dv in ws_formulas.data_validations.dataValidation:
            f_out.write(f"  Range: {dv.sqref}, Type: {dv.type}, Formula1: {dv.formula1}, Formula2: {dv.formula2}\n")
    else:
        f_out.write("  None\n")

    wb_formulas.close()
    wb_values.close()

def main():
    files = [
        r'd:\Practice Projects\transformer-manufacturing\sheets\PRO-DX.xlsx',
        r'd:\Practice Projects\transformer-manufacturing\sheets\Stock Production Register.xlsx'
    ]
    out_file = r'd:\Practice Projects\transformer-manufacturing\sheets\deep_analysis_output.txt'
    with open(out_file, 'w', encoding='utf-8') as f_out:
        for file_path in files:
            f_out.write(f"\n\n{'#'*80}\n# FILE: {os.path.basename(file_path)}\n{'#'*80}\n")
            try:
                wb = openpyxl.load_workbook(file_path, read_only=True)
                sheet_names = wb.sheetnames
                wb.close()
                f_out.write(f"Sheet names: {sheet_names}\n")
            except Exception as e:
                f_out.write(f"Failed to open {file_path}: {e}\n")
                continue
                
            for sn in sheet_names:
                analyze_sheet(file_path, sn, f_out)
    print(f"Deep analysis complete. Output written to {out_file}")

if __name__ == "__main__":
    main()
