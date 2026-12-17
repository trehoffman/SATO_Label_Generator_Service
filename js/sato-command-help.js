/*
 * Short help for each SBPL command: its purpose, format and parameters,
 * extracted from docs/CL4NX Programming Reference.pdf and keyed by section number.
 * Generated; edit by hand if an entry reads badly.
 */
var SatoCommandHelp = {
 "5.1": {
  "f": "Specifying the start of data transmission.",
  "format": "<A>",
  "params": []
 },
 "5.2": {
  "f": "Specifying the end of data transmission.",
  "format": "<Z>",
  "params": []
 },
 "5.3": {
  "f": "Specifying the number of labels to print.",
  "format": "<Q>aaaaaa",
  "params": [
   "a: Number of labels to print"
  ]
 },
 "5.4": {
  "f": "Specifying job ID number for status return.",
  "format": "<ID>aa\n<ID>aaaaa",
  "params": [
   "a: Job ID number"
  ]
 },
 "5.5": {
  "f": "Specifying job name for status return.",
  "format": "<WK>aaaaaaaaaaaaaaaa",
  "params": [
   "a: Job Name"
  ]
 },
 "5.6": {
  "f": "The BCC check of return and the item number check function are set up of the status 5.",
  "format": "<CR>a,b",
  "params": [
   "a: BCC check",
   "b: Item number check"
  ]
 },
 "6.1": {
  "f": "Specifying horizontal print position from its start point by dot.",
  "format": "<H>aaaa",
  "params": []
 },
 "6.2": {
  "f": "Specifying vertical print position from its start point by dot.",
  "format": "<V>aaaaa",
  "params": [
   "a: Vertical Print Position"
  ]
 },
 "7.1": {
  "f": "Specifying character pitch by dot.",
  "format": "<P>aa",
  "params": [
   "aa: Character pitch"
  ]
 },
 "7.2": {
  "f": "Specifying the enlargement ratio of font.",
  "format": "<L>aabb",
  "params": [
   "aa: Horizontal enlargement ratio",
   "bb: Vertical enlargement ratio"
  ]
 },
 "7.3": {
  "f": "Specifying the proportional pitch.",
  "format": "<PS>",
  "params": []
 },
 "7.4": {
  "f": "Specifying the release of proportional pitch.",
  "format": "<PR>",
  "params": []
 },
 "7.5": {
  "f": "Specifying the counter-clockwise rotation of font and barcode.",
  "format": "<%>a",
  "params": [
   "a: Rotative direction"
  ]
 },
 "7.6": {
  "f": "Shifts the base reference point for printing, and then rotates the print direction in the counterclockwise direction.",
  "format": "<R>",
  "params": []
 },
 "7.7": {
  "f": "Reverts the print direction specified by the Rotation commands, <%> and <R>, back to normal direction.",
  "format": "<N>",
  "params": []
 },
 "7.8": {
  "f": "Specifying prior to the data specification command of font or barcode, and printing specified data in a sequential order.",
  "format": "<F>aaaabcccc(,dd,ee,f)",
  "params": [
   "a: Print quantity specification of identical contents",
   "b: Increasing and decreasing specification",
   "c: Setting of increasing and decreasing value",
   "d: Valid digit number for sequential number",
   "e: Low-order invalid digit number",
   "f: Specification of Decimal/Hex sequential number"
  ]
 },
 "7.9": {
  "f": "Specifying the ruled / grid line.",
  "format": "Print of ruled line\n<FW>aabccccc",
  "params": [
   "a: Line width",
   "b: Horizontal/vertical direction",
   "c: Ruled line length",
   "a: Vertical line width",
   "b: Horizontal line width",
   "c: Vertical line length",
   "d: Horizontal line length"
  ]
 },
 "7.10": {
  "f": "Specifying the print of circle.",
  "format": "<FC>,aaa,bbb(,c,d)",
  "params": [
   "a: Radius",
   "b: Line width",
   "c: Sectional number",
   "d: Pattern"
  ]
 },
 "7.11": {
  "f": "Specifying the print of triangle.",
  "format": "<FT>,aaaa,bbbb(,cccc,d)",
  "params": [
   "a: Length of sides",
   "b: Line width",
   "c: Length of base",
   "d: Pattern"
  ]
 },
 "7.12": {
  "f": "Specifying black and white reverse print.",
  "format": "<(>aaaa, bbbbb",
  "params": [
   "a: Specification of reverse area in horizontal direction",
   "b: Specification of reverse area in vertical direction"
  ]
 },
 "7.13": {
  "f": "This command allows temporary switch-over between Kanji codes. Normally it is specified by User mode of printer LCD settings.",
  "format": "= 0: JIS code\n2: Unicode",
  "params": [
   "a: Kanji code"
  ]
 },
 "7.14": {
  "f": "Specifying the registration of form overlay.",
  "format": "<&>(aab~b)",
  "params": [
   "a: Registration key",
   "b: Comment"
  ]
 },
 "7.15": {
  "f": "Invoking form overlay.",
  "format": "</>(aa)",
  "params": [
   "a: Registration key"
  ]
 },
 "7.16": {
  "f": "Editing the portion in the previous print data.",
  "format": "<0>",
  "params": []
 },
 "7.17": {
  "f": "Copying specified area to another place.",
  "format": "<WD>VaaaaaHbbbbYcccccXdddd",
  "params": [
   "a: Vertical start point of original data",
   "b: Horizontal start point of original data",
   "c: Vertical dot size of original data",
   "d: Horizontal dot size of original data"
  ]
 },
 "7.18": {
  "f": "Specifying the print of journal",
  "format": "<J>a~a + CR",
  "params": [
   "a: Journal print column",
   "CR: Control code (0DH)"
  ]
 },
 "7.19": {
  "f": "Invoking and printing the font and logo downloaded with exclusive tool.",
  "format": "<RF>aabbbb, n~n",
  "params": [
   "a: Font ID number",
   "b: Print digit",
   "n: Print data"
  ]
 },
 "7.20": {
  "f": "Performing mirror rotation of print data.",
  "format": "<H>hhhh<V>vvvvv<RM>aaaa, bbbbb",
  "params": [
   "h: Horizontal start position of mirror rotation specification",
   "v: Vertical start position of mirror rotation specification",
   "a: Horizontal range of mirror rotation specification",
   "b: Vertical range of mirror rotation specification"
  ]
 },
 "7.21": {
  "f": "Setting the kanji set.",
  "format": "<KS>a",
  "params": []
 },
 "8.1": {
  "f": "Font with the basic size of : width 5 dots, height 9 dots is specified.",
  "format": "<X20>,n - n",
  "params": [
   "n: Print data"
  ]
 },
 "8.2": {
  "f": "Font with the basic size of : width 17 dots, height 17 dots is specified.",
  "format": "<X21>,n - n",
  "params": [
   "n: Print data"
  ]
 },
 "8.3": {
  "f": "Font with the basic size of : width 24 dots, height 24 dots is specified.",
  "format": "<X22>,n - n",
  "params": [
   "n: Print data"
  ]
 },
 "8.4": {
  "f": "Font with the basic size of : width 48 dots, height 48 dots is specified.",
  "format": "<X23>,an~n",
  "params": [
   "a: Smoothing",
   "n: Print data"
  ]
 },
 "8.5": {
  "f": "Font with the basic size of : width 48 dots, height 48 dots is specified.",
  "format": "<X24>,an~n",
  "params": [
   "a: Smoothing",
   "n: Print data"
  ]
 },
 "8.6": {
  "f": "Font with the basic size of : width 5 dots, height 9 dots is specified.",
  "format": "<XU> n~n",
  "params": [
   "n: Print data"
  ]
 },
 "8.7": {
  "f": "Font with the basic size of : width 17 dots, height 17 dots is specified.",
  "format": "<XS>n~n",
  "params": [
   "n: Print data"
  ]
 },
 "8.8": {
  "f": "Font with the basic size of : width 24 dots, height 24 dots is specified.",
  "format": "<XM>n~n",
  "params": [
   "n: Print data"
  ]
 },
 "8.9": {
  "f": "Font with the basic size of: width 48 dots, height 48 dots is specified.",
  "format": "<XB>an � n",
  "params": [
   "a: Smoothing",
   "n: Print data"
  ]
 },
 "8.10": {
  "f": "Font with the basic size of: width 48 dots, height 48 dots is specified.",
  "format": "<XL>an~n",
  "params": [
   "a: Smoothing",
   "n: Print data"
  ]
 },
 "8.11": {
  "f": "Specifies OCR-A font.",
  "format": "<OA>n~n",
  "params": [
   "n: Print data"
  ]
 },
 "8.12": {
  "f": "Specifying OCR-B font.",
  "format": "<OB>n~n",
  "params": [
   "n: Print data"
  ]
 },
 "8.13": {
  "f": "Font with the basic size of: width 5 dots, height 9 dots is specified.",
  "format": "<U>n~n",
  "params": [
   "n: Print data"
  ]
 },
 "8.14": {
  "f": "Font with the basic size of: width 8 dots, height 15 dots is specified.",
  "format": "<S>n~n",
  "params": [
   "n: Print data"
  ]
 },
 "8.15": {
  "f": "Font with the basic size of: width 13 dots, height 20 dots is specified.",
  "format": "<M>n~n",
  "params": [
   "n: Print data"
  ]
 },
 "8.16": {
  "f": "Font with the basic size of: width 18 dots, height 30 dots is specified.",
  "format": "<WB>an~n",
  "params": [
   "a: Smoothing",
   "n: Print data"
  ]
 },
 "8.17": {
  "f": "Font with the basic size of: W28 x H52 dots is specified.",
  "format": "<WL>an~n",
  "params": [
   "a: Smoothing",
   "n: Print data"
  ]
 },
 "8.18": {
  "f": "Specifying the type, size, and shape of font.",
  "format": "<$>a,bbb,ccc,d",
  "params": [
   "a: Font type",
   "b: Font width",
   "c: Font height",
   "d: Font design"
  ]
 },
 "8.19": {
  "f": "Specifies printing command of outline font",
  "format": "<$=>n~n",
  "params": [
   "n: Print data"
  ]
 },
 "8.20": {
  "f": "Specifying CG font type, font style, font size, and print data.",
  "format": "<RD>abc,ddd,eee,n~n",
  "params": [
   "a: Font type",
   "c: Font style",
   "d: Width",
   "e: Height",
   "n: Print data"
  ]
 },
 "8.21": {
  "f": "Print multiple language fonts.",
  "format": "<RG> a,b,c,ddd,eee,ffff...fff",
  "params": [
   "f: Print data"
  ]
 },
 "8.22": {
  "f": "Built-in scalable font and the TTF font downloaded using file download",
  "format": "<RH>a,bb,c,ddd,eee, ffff...fff",
  "params": []
 },
 "8.23": {
  "f": "Specifies 16x16 (width x height) dot horizontal written Kanji character print",
  "format": "<K1>an~n\n<C1>an~n",
  "params": [
   "a: Kanji selection mode",
   "n: Data"
  ]
 },
 "8.24": {
  "f": "Specifies 24x24 (width x height) dot horizontal written Kanji character print",
  "format": "<K2>an~n",
  "params": [
   "a: Kanji selection mode",
   "n: Data"
  ]
 },
 "8.25": {
  "f": "Specifies 22x22 (width x height) dot horizontal written Kanji character print",
  "format": "<K3>an~n",
  "params": [
   "a: Kanji selection mode",
   "n: Data"
  ]
 },
 "8.26": {
  "f": "Specifies 32x32 (width x height) dot horizontal written Kanji character print",
  "format": "<K4>an~n",
  "params": [
   "a: Kanji selection mode",
   "n: Data"
  ]
 },
 "8.27": {
  "f": "Specifies 40x40 (width x height) dot horizontal written Kanji character print",
  "format": "<K5>an~n",
  "params": [
   "a: Kanji selection mode",
   "n: Data"
  ]
 },
 "8.28": {
  "f": "Specifies 16x16 (width x height) dot horizontal written Kanji character print and W8 x H16 dots half size character in horizontal line.",
  "format": "<K8>an~n",
  "params": [
   "a: Kanji selection mode",
   "n: Data"
  ]
 },
 "8.29": {
  "f": "Specifies 24x24 (width x height) dot horizontal written kanji character print and W12 x H24 dots half size character in horizontal line.",
  "format": "<K9>an~n",
  "params": [
   "a: Chinese selection mode",
   "n: Data"
  ]
 },
 "8.30": {
  "f": "Specifies 22x22 (width x height) dot horizontal written kanji character print and W11 x H22 dots half size character in horizontal line.",
  "format": "<KA>an~n",
  "params": [
   "a: Chinese selection mode",
   "n: Data"
  ]
 },
 "8.31": {
  "f": "Specifies 32x32 (width x height) dot horizontal written kanji character print and W16 x H32 dots half size character in horizontal line.",
  "format": "<KB>an~n",
  "params": [
   "a: Chinese selection mode",
   "n: Data"
  ]
 },
 "8.32": {
  "f": "Specifies 40x40 (width x height) dot horizontal written kanji character print and W20 x H40 dots half size character in horizontal line.",
  "format": "<KD>an~n",
  "params": [
   "a: Chinese selection mode",
   "n: Data"
  ]
 },
 "8.33": {
  "f": "Specifies 16x16 (width x height) dot vertical written Kanji character print",
  "format": "= H: HEX character\nI: HEX character letters, smoothing function",
  "params": [
   "a: Kanji selection mode",
   "n: Data"
  ]
 },
 "8.34": {
  "f": "Specifies 24x24 (width x height) dot vertical written Kanji character print",
  "format": "= H: HEX character\nI: HEX character letters, smoothing function",
  "params": [
   "a: Kanji selection mode",
   "n: Data"
  ]
 },
 "8.35": {
  "f": "Specifies 22x22 (width x height) dot vertical written Kanji character print",
  "format": "= H: HEX character\nI: HEX character letters, smoothing function",
  "params": [
   "a: Kanji selection mode",
   "n: Data"
  ]
 },
 "8.36": {
  "f": "Specifies 32x32 (width x height) dot vertical written Kanji character print",
  "format": "= H: HEX character\nI: HEX character letters, smoothing function",
  "params": [
   "a: Kanji selection mode",
   "n: Data"
  ]
 },
 "8.37": {
  "f": "Specifies 40x40 (width x height) dot vertical written Kanji character print",
  "format": "<k5>an~n",
  "params": [
   "a: Kanji selection mode",
   "n: Data"
  ]
 },
 "8.38": {
  "f": "Specifying to print the mixture text of W16 x H16 dots Kanji and W8 x H16 dots half size character in vertical line.",
  "format": "= H: HEX character\nI: HEX character letters, smoothing function",
  "params": [
   "a: Kanji selection mode",
   "n: Data"
  ]
 },
 "8.39": {
  "f": "Specifying to print the mixture text of W24 x H24 dots Kanji and W12 x H24 dots half size character in vertical line.",
  "format": "<k9>an~n",
  "params": [
   "a: Kanji selection mode",
   "n: Data"
  ]
 },
 "8.40": {
  "f": "Specifying to print the mixture text of W22 x H22 dots Kanji and W11 x H22 dots half size character in vertical line.",
  "format": "<kA>an~n",
  "params": [
   "a: Kanji selection mode",
   "n: Data"
  ]
 },
 "8.41": {
  "f": "Specifying to print the mixture text of W32 x H32 dots Kanji and W16 x H32 dots half size character in vertical line.",
  "format": "<kB>an~n",
  "params": [
   "a: Kanji selection mode",
   "n: Data"
  ]
 },
 "8.42": {
  "f": "Specifying to print the mixture text of W40 x H40 dots Kanji and W20 x H40 dots half size character in vertical line.",
  "format": "<kD>abbn~n",
  "params": [
   "a: Kanji selection mode",
   "n: Data"
  ]
 },
 "8.43": {
  "f": "Registering 16x16 dots external fonts.",
  "format": "H: Registration code in HEX character",
  "params": [
   "a: Registration data selection",
   "b: Registration font code address",
   "n: Registered external font data"
  ]
 },
 "8.44": {
  "f": "Invokes vertical external characters saved in the printer memory to print out",
  "format": "<T2>abbn~n",
  "params": [
   "a: Registration data selection",
   "b: Registration font code address",
   "n: Registered external font data"
  ]
 },
 "9.1": {
  "f": "Specifies a barcode with a ratio of 1:3 between narrow bar and wide bar.",
  "format": "<B>abbcccn~n",
  "params": [
   "a: Barcode type",
   "b: Narrow bar width",
   "c: Barcode height",
   "n: Print data"
  ]
 },
 "9.2": {
  "f": "Specifies a barcode with a ratio of 1:2 between narrow bar and wide bar.",
  "format": "<D>abbcccn~n",
  "params": [
   "a: Barcode type",
   "b: Narrow bar width",
   "c: Barcode height",
   "n: Print data"
  ]
 },
 "9.4": {
  "f": "Specifies a barcode with a ratio of 2:5 between narrow bar and wide bar.",
  "format": "<BD>abbcccn~n",
  "params": [
   "a: Barcode symbology",
   "b: Narrow bar width",
   "c: Height of barcode",
   "n: Print data"
  ]
 },
 "9.5": {
  "f": "Specifies the ratio of the narrow bar in regard to the wide bar",
  "format": "<BT>abbccddee",
  "params": [
   "a: Barcode type",
   "b: Narrow space",
   "c: Wide space",
   "d: Narrow bar",
   "e: Wide bar"
  ]
 },
 "9.6": {
  "f": "Specifies barcode ratio, saved by <BT>",
  "format": "",
  "params": [
   "a: Narrow bar",
   "b: Height of Barcode",
   "n: Print data"
  ]
 },
 "9.7": {
  "f": "Specifying CODE93 barcode.",
  "format": "<BC>aabbbccn~n",
  "params": [
   "a: Narrow bar",
   "b: Height of Barcode",
   "c: Digit No. of data",
   "n: Print data"
  ]
 },
 "9.8": {
  "f": "Specifying UPC Add-on code (Bookland).",
  "format": "<BF>aabbn~n",
  "params": [
   "a: Narrow bar width",
   "b: Height of barcode",
   "n: Print data"
  ]
 },
 "9.9": {
  "f": "Specifying CODE128 barcode.",
  "format": "<BG>aabbbn~n",
  "params": [
   "a: Narrow bar",
   "b: Height of Barcode",
   "n: Print data"
  ]
 },
 "9.10": {
  "f": "Specifying GS1-128(UCC/EAN128) barcode for Standard Carton ID.",
  "format": "<BI>aabbbcn~n",
  "params": [
   "a: Narrow bar",
   "b: Height of Barcode",
   "c: Barcode expository font specification",
   "n: Print data"
  ]
 },
 "9.11": {
  "f": "Specifying customer barcode.",
  "format": "<BP>n~n",
  "params": []
 },
 "9.12": {
  "f": "Print USPS code.",
  "format": "<BS>aabbbccccccddddddddd(e~e)",
  "params": [
   "a: Barcode ID",
   "b: Service Type ID",
   "c: Mailer ID",
   "d: Serial Number",
   "e: Routing Code"
  ]
 },
 "9.13": {
  "f": "Specifying the composite symbol of EAN/UCC.",
  "format": "",
  "params": []
 },
 "9.14": {
  "f": "Set the height of character barcode of the first digit and the last digit to the same height of the guard bar.",
  "format": "<BL>abbcccn~n",
  "params": [
   "a: Barcode type",
   "b: Narrow bar",
   "c: Height of Barcode",
   "n: Print data"
  ]
 },
 "9.16": {
  "f": "Set the character barcode height of the first and the last digit to the same height of the guard bar.",
  "format": "",
  "params": []
 },
 "9.17": {
  "f": "Printing a customer barcode.",
  "format": "<BZ>aaaaaaa,n~n",
  "params": [
   "a: Postal code",
   "n: Print data"
  ]
 },
 "10.1": {
  "f": "Specifying PDF417",
  "format": "(Setting part)\n<2D10>,aa,bb,c,dd,ee(,f)",
  "params": [
   "a: Minimum module width",
   "b: Minimum module height",
   "c: Security level",
   "d: Number of data code words per one line",
   "e: Number of line per symbol",
   "f: Code type",
   "n: Print data"
  ]
 },
 "10.2": {
  "f": "Specifying Micro PDF417.",
  "format": "(Setting part)\n<2D12>,aa,bb,c,dd(,e)",
  "params": [
   "a: Minimum module width",
   "b: Minimum module height",
   "c: Number of data code words per rows",
   "d: Number of rows per symbol",
   "e: Binary mode",
   "n: Print data"
  ]
 },
 "10.3": {
  "f": "Specifying MaxiCode.",
  "format": "(Setting part)\n<2D20>,a(,bbb,ccc,d ~ d)",
  "params": [
   "a: Mode",
   "b: Service class",
   "c: Country code",
   "d: Postal code",
   "n: Print data"
  ]
 },
 "10.4": {
  "f": "Specifying QR Code (Model 2)",
  "format": "(Setup part)\n<2D30>,a, bb, c, d(,ee, ff, gg)",
  "params": [
   "a: Error Correction Level",
   "b: Size of one side of cell",
   "d: Concatenation mode",
   "e: Number of partitions of concatenation mode",
   "f: Sequential number partitioned by concatenation mode",
   "g: Concatenation mode parity data"
  ]
 },
 "10.5": {
  "f": "Specifying QR Code (Model 1)",
  "format": "(Setup part)\n<2D31>,a, bb, c, d(,ee, ff, gg)",
  "params": [
   "a: Error Correction Level",
   "b: Size of one side of cell",
   "d: Concatenation mode",
   "e: Number of partitions of concatenation mode",
   "f: Sequential number partitioned by concatenation mode",
   "g: Concatenation mode parity data"
  ]
 },
 "10.6": {
  "f": "Specifying QR Code (Micro QR Code)",
  "format": "(Setup part)\n<2D32>,a,bb,c",
  "params": [
   "a: Error Correction Level",
   "b: Size of one side of cell"
  ]
 },
 "10.7": {
  "f": "Specifying DataMatrix Code (ECC200).",
  "format": "(Setup part)\n<2D50>,aa,bb,ccc,ddd",
  "params": [
   "a: Horizontal cell size",
   "b: Vertical cell size",
   "c: Number of cell in one line",
   "d: Number of cell lines"
  ]
 },
 "10.8": {
  "f": "Specifying GS1 DataMatrix Code.",
  "format": "(Setup part)\n<2D51>,aa,bb,ccc,ddd",
  "params": [
   "a: Horizontal cell size",
   "b: Vertical cell size",
   "c: Number of cell in one line",
   "d: Number of cell lines"
  ]
 },
 "10.9": {
  "f": "Specifying QR code.",
  "format": "",
  "params": [
   "a: Error correction level",
   "b: Concatenation mode",
   "c: Size of one side of cell",
   "e: Sequential number partitioned by concatenation mode",
   "f: Concatenation mode parity data",
   "g: Character mode",
   "h: No. of data",
   "n: Print data"
  ]
 },
 "10.10": {
  "f": "Specifying MaxiCode.",
  "format": "<BV>a,b,c,ddddddddd,eee,fff,nn",
  "params": [
   "a: Symbol number",
   "b: Number of symbol digit",
   "c: Mode",
   "d: Postal code",
   "e: Country code",
   "f: Service class",
   "n: Low priority message"
  ]
 },
 "10.11": {
  "f": "Specifying PDF417.",
  "format": "<BK>aabbcddeeffffg~g(,h)",
  "params": [
   "a: Minimum module width",
   "b: Minimum module height",
   "c: Security level",
   "d: No. of data code words per digit",
   "e: Digit No. per symbol",
   "f: Digit No. of data",
   "g: Print data",
   "h: PDF code type"
  ]
 },
 "10.12": {
  "f": "Specifying DataMatrix (ECC200).",
  "format": "(Setup part)\n<BX>aabbccddeeefffghh",
  "params": [
   "b: Error correction level",
   "c: Cell width",
   "d: Cell pitch",
   "e: Number of cells per line",
   "f: Number of cell lines",
   "g: Mirror image",
   "h: Size of guide cell"
  ]
 },
 "10.13": {
  "f": "Specifying data for DataMatrix (ECC200).",
  "format": "(Data specification part)\n<DC>n~n",
  "params": [
   "n: Print data"
  ]
 },
 "10.14": {
  "f": "Specifying sequential number for DataMatrix.",
  "format": "(Sequential number part)\n<FX>aaabcccdddeee",
  "params": [
   "a: Number of duplication to print",
   "b: Flag of increase and decrease",
   "c: Number of increase and decrease",
   "d: Specification of digit position",
   "e: Number of digit"
  ]
 },
 "10.15": {
  "f": "Specifying any QR code version can print the code with fixed cell size. When not specified, it becomes the auto setting.",
  "format": "<QV>aa",
  "params": [
   "aa: Version number"
  ]
 },
 "11.1": {
  "f": "Specifying the print of graphic.",
  "format": "<G>abbbcccnn",
  "params": [
   "a: Data specification by HEX and BIN",
   "b: Specification of crosswise graphic area per byte",
   "c: Specification of lengthwise graphic area per byte",
   "n: Graphic data"
  ]
 },
 "11.2": {
  "f": "Specifying the print or BMP file created by such as Paint Brush of Windows.",
  "format": "<GM>aaaaa,n~n",
  "params": [
   "a: Total bytes of BMP file",
   "n: Data"
  ]
 },
 "11.3": {
  "f": "Specifying the print of PCX file created by such as Paint Brush of Windows.",
  "format": "<GP>aaaaa,n~n",
  "params": [
   "a: Total bytes of PCX file",
   "n: Data"
  ]
 },
 "12.1": {
  "f": "Specifying the speed of printing.",
  "format": "<CS>aa",
  "params": [
   "a: Print speed"
  ]
 },
 "12.2": {
  "f": "Specifies print darkness.",
  "format": "<#F>ab\n<#F>aab",
  "params": [
   "a: Print darkness level specification",
   "b: Print darkness specification"
  ]
 },
 "12.3": {
  "f": "Specifies print darkness.",
  "format": "<#E>ab",
  "params": [
   "a: Print darkness level specification",
   "b: Print darkness specification"
  ]
 },
 "12.4": {
  "f": "Specifying media size.",
  "format": "(AB fixed) *Label size is less than 9999\n<A1>VaaaaaHbbbb",
  "params": [
   "a: Height of label",
   "b: Width of label"
  ]
 },
 "12.5": {
  "f": "Changing the start point coordinate in User mode of the printer (normally).",
  "format": "<A3>VabbbHcddd",
  "params": [
   "a: Vertical start point correction sign",
   "b: Vertical start point correction (No. of dots)",
   "c: Horizontal start point correction sign",
   "d: Horizontal start point correction (No. of dots)"
  ]
 },
 "12.6": {
  "f": "Specifying the label stop position in the sensor ignored mode.",
  "format": "<EP>",
  "params": []
 },
 "12.7": {
  "f": "Specifies the number of labels to print between each cut",
  "format": "<~>aaaa",
  "params": [
   "a: Number of prints before cutting"
  ]
 },
 "12.8": {
  "f": "Cuts labels at a specified interval in a print job.",
  "format": "<CT>aaaa",
  "params": [
   "a: Number of labels between each cut"
  ]
 },
 "12.9": {
  "f": "Specifies eject and cut operation",
  "format": "<NC>",
  "params": []
 },
 "12.10": {
  "f": "Cuts labels at a specified interval in a print job.",
  "format": "<~A>aaaa",
  "params": [
   "a: Number of labels between each cut"
  ]
 },
 "12.11": {
  "f": "Specifies eject and cut operation",
  "format": "<~B>",
  "params": []
 },
 "12.12": {
  "f": "Clears print jobs and specific item in memory.",
  "format": "<*>a",
  "params": [
   "a: Item to be cleared"
  ]
 },
 "12.13": {
  "f": "Set printer offline",
  "format": "<@>",
  "params": []
 },
 "12.14": {
  "f": "Specifies to reprint the last label",
  "format": "<C>",
  "params": []
 },
 "12.15": {
  "f": "Specifies amount of line spacing and CR (Line feed)",
  "format": "<E>aaa",
  "params": [
   "a: line spacing"
  ]
 },
 "12.16": {
  "f": "Gives offset to media's stop position on the fly.",
  "format": "<PO>>abcc",
  "params": [
   "a: Offset",
   "b: Offset direction",
   "c: Amount of offset"
  ]
 },
 "12.17": {
  "f": "Specifies the sensor type.",
  "format": "<IG>a",
  "params": [
   "a: Sensor type"
  ]
 },
 "12.18": {
  "f": "Specifies print method.",
  "format": "<PH>a",
  "params": []
 },
 "12.19": {
  "f": "Specifies print mode.",
  "format": "<PM>a",
  "params": []
 },
 "12.20": {
  "f": "Sets Kanji font style to Mincho.",
  "format": "<KM>",
  "params": []
 },
 "12.21": {
  "f": "Sets Kanji font style to Gothic.",
  "format": "<KG>",
  "params": []
 },
 "12.22": {
  "f": "Specify the European code page to be used.",
  "format": "<CE>a~a(,b)",
  "params": [
   "a: Code page name",
   "b: Code page setting maintain"
  ]
 },
 "12.23": {
  "f": "Executes Tear off compulsory.",
  "format": "<TK>",
  "params": []
 },
 "12.24": {
  "f": "Specifies waiting time for optional device",
  "format": "<TW>aaa",
  "params": []
 },
 "12.25": {
  "f": "Deletes CR/LF included in print commands.",
  "format": "<CL>a",
  "params": [
   "a: Delete CR/LF"
  ]
 },
 "13.1": {
  "f": "Specifying the calendar.",
  "format": "<WT>aabbccddee",
  "params": [
   "a: Year",
   "b: Month",
   "c: Day",
   "d: Hour",
   "e: Minutes"
  ]
 },
 "13.2": {
  "f": "Specifying addition of calendar date.",
  "format": "<WP>abbb",
  "params": [
   "a: Specification of Year-Month-Day",
   "b: Specification of additional value for Y-M-D-h"
  ]
 },
 "13.3": {
  "f": "Specifying the print of calendar.",
  "format": "<WA>Parameter",
  "params": [
   "a: Specification of print contents"
  ]
 },
 "14.1": {
  "f": "Specifying the slot number for use.",
  "format": "<CC>a",
  "params": [
   "a: Slot number"
  ]
 },
 "14.2": {
  "f": "Specifying the format (initialization) of memory card.",
  "format": "<FM>aaaaaaaa",
  "params": [
   "a: User ID"
  ]
 },
 "14.3": {
  "f": "Specifying the format (initialization) of memory card.",
  "format": "<BJF>aaaaaaaa",
  "params": [
   "a: User ID"
  ]
 },
 "14.4": {
  "f": "Printing status of memory card.",
  "format": "<FP>",
  "params": []
 },
 "14.5": {
  "f": "Printing status of memory card.",
  "format": "<BJS>",
  "params": []
 },
 "14.6": {
  "f": "Specifying the registration of fixed print contents to a memory card.",
  "format": "",
  "params": [
   "a: Registration No.",
   "b: Size specification of window width",
   "c: Size specification of window height"
  ]
 },
 "14.7": {
  "f": "Invoking the contents in memory card with Registration of Form Overlay <&S>.",
  "format": "<&R>,aa",
  "params": [
   "a: Registration Number"
  ]
 },
 "14.8": {
  "f": "Registering print format.",
  "format": "<YS>,aaa",
  "params": []
 },
 "14.9": {
  "f": "Registering items within the field of Registration of Format <YS>.",
  "format": "</N>,aa,bb",
  "params": [
   "a: Field number",
   "b: Digit number of print"
  ]
 },
 "14.10": {
  "f": "Invoking and printing out the format registered with Registration of Format <YS>.",
  "format": "<YR>,aaa",
  "params": []
 },
 "14.11": {
  "f": "Invoking the items registered with Registration of Field and specifying data.",
  "format": "</D>,aa,n~n",
  "params": [
   "a: Field number",
   "n: Data"
  ]
 },
 "14.12": {
  "f": "Specifying the registration of graphic pattern data.",
  "format": "<GI>abbbcccdddn~n",
  "params": [
   "a: Selection of data transfer in HEX or BIN",
   "b: Specification of crosswise graphic area per byte",
   "c: Specification of lengthwise graphic area per byte",
   "d: Registration number",
   "n: Data"
  ]
 },
 "14.13": {
  "f": "Invoking and printing out the data registered with Registration of Graphic <GI>.",
  "format": "<GR>aaa",
  "params": [
   "a: Registration number"
  ]
 },
 "14.14": {
  "f": "Specifying the registration of BMP file created by such as Paint Brush of Windows.",
  "format": "<GT> aaa,bbbbb,n~n",
  "params": [
   "a: Registration number",
   "b: Total bytes of BMP file",
   "n: Data"
  ]
 },
 "14.15": {
  "f": "Invoking and printing out the data registered with Registration of BMP File<GT>.",
  "format": "<GC>aaa",
  "params": [
   "a: Registration number"
  ]
 },
 "14.16": {
  "f": "Specifying the registration of PCX file created by such as Paint Brush of Windows.",
  "format": "<PI>aaa,bbbbb,n~n",
  "params": [
   "a: Registration number",
   "b: Total bytes of PCX file",
   "n: Data"
  ]
 },
 "14.17": {
  "f": "Invoking and printing out the data registered with Registration of PCX File <PI>.",
  "format": "<PY>aaa",
  "params": [
   "a: Registration number"
  ]
 },
 "14.23": {
  "f": "Specifying registration of True Type Font.",
  "format": "<BJ>(aabb\n<BJD>ccddddee\n<BJ>)",
  "params": [
   "a: Font description",
   "b: Date",
   "c: Memory offset",
   "d: Number of data bytes",
   "e: Font data to download"
  ]
 },
 "14.24": {
  "f": "Valid Range : 00 to 99 Specifying True Type Font call. Valid Range : 01 to 12 Valid Range : 01 to 12",
  "format": "",
  "params": [
   "a: Font ID",
   "b: Horizontal scale factor",
   "c: Vertical scale factor",
   "d: Word Pitch",
   "e: Reserve",
   "f: Number of print characters",
   "n: Data"
  ]
 },
 "15.1": {
  "f": "Feeding forward or backward for the specified number of labels.",
  "format": "<IK>a(,bbbb)",
  "params": [
   "a: Feed direction",
   "b: Number of label feed"
  ]
 },
 "16.1": {
  "f": "This command writes the EPC code and other data to the EPC corresponding RFID tag. The standard format (three-character parameter identifier) is used when using the memory area extended for each IC chip manufacturer.",
  "format": "<IP0>e:h(,pcw:xxx)(,epc:xxxx...xxxx)(,usr:xxxx...xxxx)|(,usa:dddd,aaaaa...aaaa)(,lck:bbbbb);\n<IP0>e:a,c:d,s:d,d:ddddddddddddd(,o:xxx)(,m:bbbbb)(,k:xxxxxxxx)(,a:xxxxxxxx)(,p:xxxxxxxx);\n<IP0>e:c,f:d,c:d,t:d,d:ddddddddddddddddd,n:dddddddddddd(,o:xxx)(,m:bbbbb)(,k:xxxxxxxx)(,a:xxxxxxxx)(,p:xxxxxx\nxx);",
  "params": [
   "a: Conventional format"
  ]
 },
 "16.3": {
  "f": "This command specifies the antenna output power. The antenna output power for the write command and the antenna output power for the read command can be set to separate values.",
  "format": "<IP5>aaa(,bbb)",
  "params": []
 },
 "16.4": {
  "f": "This command specifies the printing of the trade mark in the tag label.",
  "format": "<TM>a",
  "params": []
 },
 "16.5": {
  "f": "Reads data from RFID tag and develops to specified direction to make it possible to print on label.",
  "format": "<TU>a (,bbcccdddnn)",
  "params": []
 },
 "16.6": {
  "f": "This command is used to return EPC/TID together with the result when data is written to the RFID tag by the <IP0> command.",
  "format": "<RU>,aa",
  "params": []
 }
};
