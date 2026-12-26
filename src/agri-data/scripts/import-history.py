"""Import Ministry XLS tables with xlrd and the orchard PDF with pypdf.
Run from the repository root after installing xlrd==2.0.2 and pypdf.
The original files are kept in src/agri-data/sources.
"""
from pathlib import Path
import copy
import datetime
import json
import re
import xlrd
from pypdf import PdfReader
from source_quality import apply_reconciliation_notes

base = Path("src/agri-data")
def read(name):
    return json.loads((base / "data" / name).read_text(encoding="utf-8"))
def save(name, value):
    apply_reconciliation_notes(name, value)
    (base / "data" / name).write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
regions = read("regions.json")
codes = {r["name"]: r["code"] for r in regions}
codes["Общо за страната"] = "country"
aliases = {
 "Ябълки":"apples", "Круши":"pears", "Кайсии и зарзали":"apricots", "Праскови и нектарини":"peaches",
 "Сливи и джанки":"plums", "Череши":"cherries", "Вишни":"sour-cherries", "Орехи":"walnuts", "Малини":"raspberries",
 "Домати":"tomatoes", "Пипер (сладък и лют)":"peppers", "Краставици и корнишони":"cucumbers",
 "Патладжан":"aubergines", "Дини и пъпеши***":"melons", "Картофи":"potatoes", "Главесто зеле":"cabbage",
 "Лук кромид - зрял":"onions", "Ягоди":"strawberries"
}
def number(value):
    if isinstance(value, (int,float)): return value
    if str(value).strip().lower() in ("с","c","-","", "…","..."): return None
    raise ValueError("Unrecognised observation " + repr(value))

for family,sheetname,lastyear,url,date in [
 ("fruits","Table4.2",2023,"https://www.mzh.government.bg/media/filer_public/2026/04/21/04-agrostatistical_referencebook2000-2025_-_fruits.xls","2026-04-21"),
 ("vegetables","Table3.2",2024,"https://www.mzh.government.bg/media/filer_public/2026/04/22/03-agrostatistical_referencebook2001-2025_-_vegetables.xls","2026-04-22")
]:
    sheet = xlrd.open_workbook(base / "sources" / (family + "-history.xls")).sheet_by_name(sheetname)
    extracted = {}
    for h in range(sheet.nrows):
        for col in range(0,sheet.ncols,7):
            if col+5>=sheet.ncols: continue
            year=sheet.cell_value(h,col+1)
            if not isinstance(year,(float,int)) or not 2019<=year<=2025: continue
            if "Статистически" not in str(sheet.cell_value(h,col)): continue
            for offset in range(1,6):
                label=str(sheet.cell_value(h+1,col+offset)).strip()
                if label not in aliases: continue
                id=aliases[label]
                crop=extracted.setdefault(int(year),{}).setdefault(id,dict(id=id,crop=label.replace("***","")))
                for key,delta in [("area",5),("production",16),("yield",27)]:
                    records={}
                    for row in range(h+delta+1,min(h+delta+11,sheet.nrows)):
                        region=str(sheet.cell_value(row,col)).strip()
                        if region in codes:
                            records[codes[region]]=number(sheet.cell_value(row,col+offset))
                    assert set(records)==set(codes.values()),(family,year,id,key,records)
                    crop[key]=dict(country=records.pop("country"),values=records)
    template=read(family+"-2025.json")
    # Cross-check the XLS extraction against independently imported bulletin figures.
    for year in ([2024,2025] if family=="fruits" else [2025]):
        bulletin=read(family+"-"+str(year)+".json")
        for c in bulletin["crops"]:
            if c["id"] not in extracted[year]:continue
            for key in ("area","production","yield"):
                if c[key]!=extracted[year][c["id"]][key]:
                    print("Edition difference",family,year,c["id"],key,c[key],extracted[year][c["id"]][key])
    for year in range(2019,lastyear+1):
        data=copy.deepcopy(template)
        data["year"]=year
        data["source"]=dict(name="МЗХ, Агростатистически справочник, "+sheetname,url=url,file="sources/"+family+"-history.xls",
                            publishedAt=date,importedAt=datetime.date.today().isoformat())
        data["crops"]=list(extracted[year].values())
        data["qualityNotes"]=[]
        for crop in data["crops"]:
            if family=="fruits":
                crop["productionScope"]="По местоположение на стопанствата, а не на насажденията."
            else:
                crop["productionScope"]="Производството включва оранжерии, освен групата „Дини и пъпеши“, която е без оранжерийно производство."
        if family=="vegetables":
            data["methodology"]="Реколтираните площи и средните добиви са за открити площи. Историческите издания могат да съдържат преразгледани оценки. „с“ е конфиденциална стойност. Непубликуваните числови стойности остават празни."
        for crop in data["crops"]:
            for key in ("area","production"):
                vals=list(crop[key]["values"].values())
                if None not in vals:
                    if abs(sum(vals)-crop[key]["country"])>3:
                        data["qualityNotes"].append(crop["crop"]+" · "+{"production":"Производство (т)","area":"Реколтирана площ (ха)"}[key]+": сборът по райони е "+format(sum(vals),"g")+", а публикуваното общо е "+format(crop[key]["country"],"g")+". Запазени са стойностите от източника.")
        save(family+"-"+str(year)+".json",data)
        print(family,year,len(data["crops"]))

# Province figures are planted areas, from a separate structural survey.
geo=json.loads(Path("mobile/src/data/bulgaria-provinces.json").read_text(encoding="utf-8"))
province_codes={f["properties"]["name"]: f["properties"]["code"] for f in geo["features"]}
province_codes.update({"София-област":"BG-23","София област":"BG-23","София-град":"BG-22","Общо":"country","Total":"country"})
book=PdfReader(base/"sources/orchard-structure-2023.pdf")
columns=[
 [("apples","Ябълки"),("pears","Круши"),("peaches","Праскови и нектарини"),("apricots","Кайсии и зарзали"),("table-grapes","Десертно грозде")],
 [("plums","Сливи"),("cherries","Череши"),("sour-cherries","Вишни"),("walnuts","Орехи"),("hazelnuts","Лешници"),("almonds","Бадеми"),("raspberries","Малини")]
]
crops=[]
for page,labels in enumerate(columns):
    rows={}
    for line in book.pages[page].extract_text(extraction_mode="layout").splitlines():
        cols=re.split(r"\s{2,}",line.strip())
        if len(cols)>1 and cols[1] in province_codes:cols=cols[1:]
        if len(cols)!=len(labels)+1 or cols[0] not in province_codes:continue
        code=province_codes[cols[0]]
        assert code not in rows
        # The bulletin defines "-" as no occurrence. Published "0" remains zero too.
        rows[code]=[0 if v=="-" else number(int(v.replace(" ","")) if v not in ("с","c") else v) for v in cols[1:]]
    assert len(rows)==29,(page,rows.keys())
    for i,(id,name) in enumerate(labels):
        crops.append(dict(id=id,crop=name,productionScope="Засадени площи по местоположение на насажденията.",
                          **{"planted-area":dict(country=rows["country"][i],values={c:vs[i] for c,vs in rows.items() if c!="country"})}))
data=dict(year=2023,geoLevel="ADM1",boundaryVersion="BG области, 28 области",sector="Овощарство",status="preliminary",
          source=dict(name="МЗХ, бюлетин № 448, таблици 1–2, стр. 1–2",
          url="https://www.mzh.government.bg/media/filer_public/2025/01/17/ra448_publicationstructureorchard2023-preliminaryresults.pdf",
          file="sources/orchard-structure-2023.pdf",publishedAt="2025-01-17",importedAt=datetime.date.today().isoformat()),
          indicators=[dict(id="planted-area",name="Засадена площ",unit="дка",unitName="Декари",kind="total",sourceUnit="ха",factor=10)],crops=crops,
          areaScope="Засадени площи по местоположение на насажденията.",
          methodology="Предварителни резултати от структурното изследване за 2023 г. Показва засадени площи по области. Годишните карти показват реколтирани площи и производство по статистически райони. Двете изследвания имат различен обхват. „с“ е конфиденциална стойност; „–“ означава няма случай.")
save("orchard-provinces-2023.json",data)
print("province crops",len(crops))

# The 2019 fruit block in the later workbook has shifted area columns.
# Use the original published 2019 report instead of guessing column corrections.
report=PdfReader(base/"sources/agrostatistical-results-2019.pdf")
text="\n".join(report.pages[i].extract_text(extraction_mode="layout") for i in [13,14]).replace("\u00a0"," ")
d=read("fruits-2019.json")
lookup={r["name"]:r["code"] for r in regions}
lookup["България"]="country"
column={"apples":0,"pears":1,"peaches":2,"apricots":3,"plums":4,"cherries":5,"sour-cherries":6,"walnuts":7,"raspberries":8}
for key,table,end in [("area","4.2","4.3"),("production","4.4","4.5"),("yield","4.6","4.7")]:
    part=text.split("Таблица "+table+".")[1].split("Таблица "+end+".")[0]
    rows={}
    for line in part.splitlines():
        cols=re.split(r"\s{2,}",line.strip())
        if cols[0] not in lookup:continue
        if len(cols)<10:continue
        rows[lookup[cols[0]]]=[int(v.replace(" ","")) for v in cols[1:10]]
    assert len(rows)==7,(key,rows.keys())
    for crop in d["crops"]:
        i=column[crop["id"]]
        crop[key]=dict(country=rows["country"][i],values={c:v[i] for c,v in rows.items() if c!="country"})
        if key!="yield":assert abs(sum(crop[key]["values"].values())-crop[key]["country"])<=3
d["source"].update(name="МЗХ, Резултати 2019, таблици 4.2, 4.4 и 4.6, PDF стр. 14–15",
    url="https://www.mzh.government.bg/media/filer_public/2022/10/25/agrostatistical_result_2019.pdf",
    file="sources/agrostatistical-results-2019.pdf",publishedAt="2022-10-25")
d["qualityNotes"]=[]
save("fruits-2019.json",d)
print("2019 fruits verified against original report")
