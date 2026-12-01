import json
from pathlib import Path
import sys
from xml.etree import ElementTree as ET
from zipfile import ZipFile


def add_source_links(path, links):
    sheet_ns = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'
    document_rels = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
    package_rels = 'http://schemas.openxmlformats.org/package/2006/relationships'
    ET.register_namespace('x', sheet_ns)
    ET.register_namespace('r', document_rels)
    ET.register_namespace('', package_rels)
    sheet_part = 'xl/worksheets/sheet2.xml'
    rels_part = 'xl/worksheets/_rels/sheet2.xml.rels'
    staging = path.with_suffix('.staging.xlsx')

    with ZipFile(path) as original, ZipFile(staging, 'w') as output:
        sheet = ET.fromstring(original.read(sheet_part))
        rels = ET.fromstring(original.read(rels_part))
        hyperlinks = ET.Element(f'{{{sheet_ns}}}hyperlinks')
        insert_at = next(i for i, node in enumerate(sheet)
                         if node.tag == f'{{{sheet_ns}}}pageMargins')
        sheet.insert(insert_at, hyperlinks)
        for index, (cell, url) in enumerate(links, 1):
            key = f'rIdSource{index}'
            ET.SubElement(hyperlinks, f'{{{sheet_ns}}}hyperlink', {
                'ref': cell, f'{{{document_rels}}}id': key,
            })
            ET.SubElement(rels, f'{{{package_rels}}}Relationship', {
                'Id': key, 'Type': f'{document_rels}/hyperlink',
                'Target': url, 'TargetMode': 'External',
            })
        for part in original.infolist():
            updated = {sheet_part: sheet, rels_part: rels}.get(part.filename)
            data = original.read(part) if updated is None else ET.tostring(updated, encoding='utf-8', xml_declaration=True)
            output.writestr(part, data)
    staging.replace(path)


if __name__ == '__main__':
    add_source_links(Path(sys.argv[1]), json.load(sys.stdin))
