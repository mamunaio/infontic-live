(()=>{
'use strict'
const pages=[
 [
  "Address labels",
  "/avery-5160-canva-template/#bulk-maker"
 ],
 [
  "Return addresses",
  "/avery-5167-canva-template/#address-preview"
 ],
 [
  "Shipping labels",
  "/avery-5163-8163-canva-template/#shipping-preview"
 ],
 [
  "Round stickers",
  "/avery-22807-canva-template/#round-designer"
 ],
 [
  "Product labels",
  "/how-to-make-product-labels-for-small-business/#designer"
 ],
 [
  "Name badges",
  "/avery-5395-canva-template/#badge-maker"
 ],
 [
  "Business addresses",
  "/avery-5161-canva-template/#address-preview"
 ],
 [
  "All label makers",
  "/label-maker/"
 ],
 [
  "Label size calculator",
  "/free-label-size-calculator/"
 ],
 [
  "Barcode & QR generator",
  "/barcode-qr-code-label-generator/"
 ],
 [
  "Shipping PDF tools",
  "/shipping-label-tools/"
 ],
 [
  "Canva tools",
  "/canva-tools/"
 ],
 [
  "Excel tools",
  "/excel-tools/"
 ],
 [
  "Google Sheets tools",
  "/google-sheets-tools/"
 ],
 [
  "Candle label sizes",
  "/how-to-make-candle-labels-at-home/#calculator"
 ],
 [
  "Repeat a design",
  "/how-to-print-multiple-copies-of-one-canva-design-on-avery-labels/#generator"
 ],
 [
  "Word",
  "/word-printing-guides/"
 ],
 [
  "Google Docs",
  "/google-docs-printing-guides/"
 ],
 [
  "Excel",
  "/excel-printing-guides/"
 ],
 [
  "Google Sheets",
  "/google-sheets-printing-guides/"
 ],
 [
  "Canva",
  "/canva-printing-guides/"
 ],
 [
  "Barcode & QR",
  "/barcode-printing-guides/"
 ],
 [
  "Shipping",
  "/shipping-label-printing-guides/"
 ],
 [
  "Inventory",
  "/inventory-label-guides/"
 ],
 [
  "Product packaging",
  "/product-label-guides/"
 ],
 [
  "Thermal printers",
  "/thermal-printer-guides/"
 ],
 [
  "Sticker making",
  "/sticker-printing-guides/"
 ],
 [
  "All printing guides",
  "/guides/"
 ],
 [
  "How to Print Avery Labels in Word",
  "/how-to-print-avery-labels-in-word/"
 ],
 [
  "How to Mail Merge Labels from Excel to Word",
  "/how-to-mail-merge-labels-from-excel-to-word/"
 ],
 [
  "How to Fix Avery Labels Not Aligning in Word",
  "/how-to-fix-avery-labels-not-aligning-in-word/"
 ],
 [
  "How to Print Different Labels on One Sheet in Word",
  "/how-to-print-different-labels-on-one-sheet-in-word/"
 ],
 [
  "How to Print Return Address Labels in Word",
  "/how-to-print-return-address-labels-in-word/"
 ],
 [
  "How to Create Custom Label Sizes in Word",
  "/how-to-create-custom-label-sizes-in-word/"
 ],
 [
  "How to Fix Mail Merge Labels Repeating the Same Address",
  "/how-to-fix-mail-merge-labels-repeating-the-same-address/"
 ],
 [
  "How to Print Avery Labels in Google Docs",
  "/how-to-print-avery-labels-in-google-docs/"
 ],
 [
  "How to Mail Merge Labels from Google Sheets to Google Docs",
  "/how-to-mail-merge-labels-from-google-sheets-to-google-docs/"
 ],
 [
  "How to Print Return Address Labels in Google Docs",
  "/how-to-print-return-address-labels-in-google-docs/"
 ],
 [
  "How to Print Different Labels on One Sheet in Google Docs",
  "/how-to-print-different-labels-on-one-sheet-in-google-docs/"
 ],
 [
  "How to Create Custom Label Sizes in Google Docs",
  "/how-to-create-custom-label-sizes-in-google-docs/"
 ],
 [
  "How to Fix Label Alignment in Google Docs",
  "/how-to-fix-label-alignment-in-google-docs/"
 ],
 [
  "How to Print Name Tags from Excel",
  "/how-to-print-name-tags-from-excel/"
 ],
 [
  "How to Print Address Labels from Excel",
  "/how-to-print-address-labels-from-excel/"
 ],
 [
  "How to Print Return Address Labels from Excel",
  "/how-to-print-return-address-labels-from-excel/"
 ],
 [
  "How to Print Shipping Labels from Excel",
  "/how-to-print-shipping-labels-from-excel/"
 ],
 [
  "How to Print Multiple Copies of Each Label from Excel",
  "/how-to-print-multiple-copies-of-each-label-from-excel/"
 ],
 [
  "How to Keep Leading Zeros in ZIP Codes in Excel",
  "/how-to-keep-leading-zeros-in-zip-codes-in-excel/"
 ],
 [
  "How to Split a Full Address into Separate Columns in Excel",
  "/how-to-split-a-full-address-into-separate-columns-in-excel/"
 ],
 [
  "How to Remove Duplicate Addresses in Excel Before Printing Labels",
  "/how-to-remove-duplicate-addresses-in-excel-before-printing-labels/"
 ],
 [
  "How to Merge First and Last Names in Excel for Mailing Labels",
  "/how-to-merge-first-and-last-names-in-excel-for-mailing-labels/"
 ],
 [
  "How to Fix CSV Import Errors When Printing Labels",
  "/how-to-fix-csv-import-errors-when-printing-labels/"
 ],
 [
  "Free Excel Tools for Mailing Labels",
  "/excel-tools/"
 ],
 [
  "How to Create a Christmas Card Address List",
  "/how-to-create-a-christmas-card-address-list/"
 ],
 [
  "How to Print Envelope Addresses at Home",
  "/how-to-print-envelope-addresses-at-home/"
 ],
 [
  "How to Format US Mailing Addresses",
  "/how-to-format-us-mailing-addresses/"
 ],
 [
  "How to Create a Customer Contact List in Google Sheets",
  "/how-to-create-a-customer-contact-list-in-google-sheets/"
 ],
 [
  "Free Wedding Guest Address Spreadsheet",
  "/free-wedding-guest-address-spreadsheet/"
 ],
 [
  "Free Google Sheets Mailing List Template",
  "/google-sheets-mailing-list-template/"
 ],
 [
  "Free Google Sheets Address Book Template",
  "/google-sheets-address-book-template/"
 ],
 [
  "How to Print Address Labels from Google Sheets",
  "/how-to-print-address-labels-from-google-sheets/"
 ],
 [
  "How to Print Name Tags from Google Sheets",
  "/how-to-print-name-tags-from-google-sheets/"
 ],
 [
  "How to Print Return Address Labels from Google Sheets",
  "/how-to-print-return-address-labels-from-google-sheets/"
 ],
 [
  "How to Print Shipping Labels from Google Sheets",
  "/how-to-print-shipping-labels-from-google-sheets/"
 ],
 [
  "How to Print Multiple Copies of Each Label from Google Sheets",
  "/how-to-print-multiple-copies-of-each-label-from-google-sheets/"
 ],
 [
  "How to Keep Leading Zeros in ZIP Codes in Google Sheets",
  "/how-to-keep-leading-zeros-in-zip-codes-in-google-sheets/"
 ],
 [
  "How to Split a Full Address into Separate Columns in Google Sheets",
  "/how-to-split-a-full-address-into-separate-columns-in-google-sheets/"
 ],
 [
  "How to Remove Duplicate Addresses in Google Sheets",
  "/how-to-remove-duplicate-addresses-in-google-sheets/"
 ],
 [
  "How to Merge First and Last Names in Google Sheets",
  "/how-to-merge-first-and-last-names-in-google-sheets/"
 ],
 [
  "How to Fix CSV Import Errors in Google Sheets",
  "/how-to-fix-csv-import-errors-in-google-sheets/"
 ],
 [
  "Free Google Sheets Tools for Labels & Name Tags",
  "/google-sheets-tools/"
 ],
 [
  "Avery Labels in Canva: Free Templates & Printing Guide",
  "/print-avery-labels-from-canva/"
 ],
 [
  "How to Make Avery Labels in Canva",
  "/how-to-make-avery-labels-in-canva/"
 ],
 [
  "How to Upload Avery Templates to Canva",
  "/how-to-upload-avery-templates-to-canva/"
 ],
 [
  "How to Print Multiple Copies of One Canva Design on Avery Labels",
  "/how-to-print-multiple-copies-of-one-canva-design-on-avery-labels/"
 ],
 [
  "How to Mail Merge Avery Labels in Canva",
  "/how-to-mail-merge-avery-labels-in-canva/"
 ],
 [
  "How to Fix Canva Label Printing Alignment",
  "/how-to-fix-canva-label-printing-alignment/"
 ],
 [
  "How to Fix Blurry Canva Labels When Printing",
  "/how-to-fix-blurry-canva-labels-when-printing/"
 ],
 [
  "How to Print Canva Labels at Actual Size Without Scaling",
  "/how-to-print-canva-labels-at-actual-size-without-scaling/"
 ],
 [
  "Canva Bleed & Safe Zone Checker",
  "/canva-bleed-safe-zone-checker/"
 ],
 [
  "Free Canva Tools for Avery Labels",
  "/canva-tools/"
 ],
 [
  "Free Barcode & QR Code Label Generator",
  "/barcode-qr-code-label-generator/"
 ],
 [
  "How to Create Barcode Labels in Excel",
  "/how-to-create-barcode-labels-in-excel/"
 ],
 [
  "How to Print Barcode Labels from Google Sheets",
  "/how-to-print-barcode-labels-from-google-sheets/"
 ],
 [
  "How to Create QR Code Labels in Canva",
  "/how-to-create-qr-code-labels-in-canva/"
 ],
 [
  "How to Print Barcode Labels in Word",
  "/how-to-print-barcode-labels-in-word/"
 ],
 [
  "Code 128 vs UPC vs EAN",
  "/code-128-vs-upc-vs-ean/"
 ],
 [
  "How to Create SKU Numbers for Small Business",
  "/how-to-create-sku-numbers-for-small-business/"
 ],
 [
  "How to Fix Barcode Scanning Problems",
  "/how-to-fix-barcode-scanning-problems/"
 ],
 [
  "How to Create an Invoice in Google Sheets",
  "/how-to-create-an-invoice-in-google-sheets/"
 ],
 [
  "How to Create an Invoice in Excel",
  "/how-to-create-an-invoice-in-excel/"
 ],
 [
  "How to Make a Receipt for Small Business",
  "/how-to-make-a-receipt-for-small-business/"
 ],
 [
  "How to Make a Delivery Note · Free Delivery Note Maker",
  "/how-to-make-a-delivery-note/"
 ],
 [
  "How to Create a Purchase Order · Free Purchase Order Generator",
  "/how-to-create-a-purchase-order/"
 ],
 [
  "How to Print a Foldable Greeting Card (Free Card Maker)",
  "/how-to-print-a-foldable-greeting-card/"
 ],
 [
  "How to Print Multiple Photos on One Page (Free Layout Maker)",
  "/how-to-print-multiple-photos-on-one-page/"
 ],
 [
  "How to Print a PDF at Actual Size (Free Scale Calculator)",
  "/how-to-print-a-pdf-at-actual-size/"
 ],
 [
  "How to Print Double-Sided on a Single-Sided Printer",
  "/how-to-print-double-sided-on-a-single-sided-printer/"
 ],
 [
  "How to Print Multiple PDF Pages on One Sheet (Free Tool)",
  "/how-to-print-multiple-pdf-pages-on-one-sheet/"
 ],
 [
  "How to Print a Large Poster on Multiple Pages (Free Tool)",
  "/how-to-print-a-large-poster-on-multiple-pages/"
 ],
 [
  "How to Print a PDF as a Booklet (Free Booklet Maker)",
  "/how-to-print-a-pdf-as-a-booklet/"
 ],
 [
  "How to Print Double-Sided Flashcards (Free PDF Maker)",
  "/how-to-print-double-sided-flashcards/"
 ],
 [
  "How to Align Double-Sided Business Cards (Free Calculator)",
  "/how-to-align-double-sided-business-cards/"
 ],
 [
  "Free 3×5 Index Card Template & Printable Card Maker",
  "/free-index-card-template/"
 ],
 [
  "How to Create a Proforma Invoice · Free Proforma Invoice Generator",
  "/how-to-create-a-proforma-invoice/"
 ],
 [
  "How to Create a Price Quote for Small Business · Free Quotation Generator",
  "/how-to-create-a-price-quote-for-small-business/"
 ],
 [
  "How to Create an Invoice for Small Business",
  "/how-to-create-an-invoice-for-small-business/"
 ],
 [
  "How to Create an Order Form for Small Business · Printable Order Form Maker",
  "/how-to-create-an-order-form-for-small-business/"
 ],
 [
  "How to Create a Warehouse Pick List · Free Pick List Generator",
  "/how-to-create-a-warehouse-pick-list/"
 ],
 [
  "How to Create a Return Form for Online Orders · Free Return Form Generator",
  "/how-to-create-a-return-form-for-online-orders/"
 ],
 [
  "How to Create a Packing Slip · Free Packing Slip Generator",
  "/how-to-create-a-packing-slip/"
 ],
 [
  "How to Create Packing Slips in Excel · Free Bulk Packing Slip Generator",
  "/how-to-create-packing-slips-in-excel/"
 ],
 [
  "How to Create Inventory Labels in Excel",
  "/how-to-create-inventory-labels-in-excel/"
 ],
 [
  "How to Create Asset Tags with QR Codes",
  "/how-to-create-asset-tags-with-qr-codes/"
 ],
 [
  "How to Create Sequentially Numbered Labels",
  "/how-to-create-sequentially-numbered-labels/"
 ],
 [
  "How to Make Warehouse Bin Labels",
  "/how-to-make-warehouse-bin-labels/"
 ],
 [
  "How to Make Storage Bin Labels",
  "/how-to-make-storage-bin-labels/"
 ],
 [
  "How to Make Shelf Labels for Retail Stores",
  "/how-to-make-shelf-labels-for-retail-stores/"
 ],
 [
  "How to Make Price Tags for Small Business",
  "/how-to-make-price-tags-for-small-business/"
 ],
 [
  "How to Make a Sticker Sheet at Home",
  "/how-to-make-a-sticker-sheet-at-home/"
 ],
 [
  "How to Make Round Stickers in Canva",
  "/how-to-make-round-stickers-in-canva/"
 ],
 [
  "How to Make Die Cut Stickers at Home",
  "/how-to-make-die-cut-stickers-at-home/"
 ],
 [
  "How to Print Stickers on Sticker Paper",
  "/how-to-print-stickers-on-sticker-paper/"
 ],
 [
  "How to Make Waterproof Stickers at Home",
  "/how-to-make-waterproof-stickers-at-home/"
 ],
 [
  "How to Print Stickers Without a Cricut",
  "/how-to-print-stickers-without-a-cricut/"
 ],
 [
  "How Much Does It Cost to Make Stickers?",
  "/how-much-does-it-cost-to-make-stickers/"
 ],
 [
  "How to Make Product Labels for Small Business · Free Product Label Designer",
  "/how-to-make-product-labels-for-small-business/"
 ],
 [
  "How to Create Product Labels in Bulk from Excel · Free Bulk Product Label Generator",
  "/how-to-create-product-labels-in-bulk-from-excel/"
 ],
 [
  "How to Make Candle Labels at Home · Candle Label Size Calculator",
  "/how-to-make-candle-labels-at-home/"
 ],
 [
  "How to Make Candle Warning Labels · Interactive Warning Label Layout Designer",
  "/how-to-make-candle-warning-labels/"
 ],
 [
  "How to Make Labels for Jars · Jar Label Size Calculator",
  "/how-to-make-labels-for-jars/"
 ],
 [
  "How to Make Bottle Labels in Canva · Bottle Label Wrap Calculator",
  "/how-to-make-bottle-labels-in-canva/"
 ],
 [
  "How to Make Soap Labels at Home · Free Soap Label Designer",
  "/how-to-make-soap-labels-at-home/"
 ],
 [
  "How to Make Thank You Stickers for Small Business · Free Thank You Sticker Maker",
  "/how-to-make-thank-you-stickers-for-small-business/"
 ],
 [
  "How to Make Custom Packaging Stickers · Interactive Packaging Sticker Designer",
  "/how-to-make-custom-packaging-stickers/"
 ],
 [
  "How to Make Hang Tags for Clothing · Free Interactive Hang Tag Maker",
  "/how-to-make-hang-tags-for-clothing/"
 ],
 [
  "How to Make Handmade Product Care Cards · Free Interactive Care Card Generator",
  "/how-to-make-handmade-product-care-cards/"
 ],
 [
  "How to Make Etsy Thank You Cards · Free Interactive Thank You Card Maker",
  "/how-to-make-etsy-thank-you-cards/"
 ],
 [
  "How to Calculate Packaging Cost per Product · Interactive Packaging Cost Calculator",
  "/how-to-calculate-packaging-cost-per-product/"
 ],
 [
  "How to Choose the Right Shipping Box Size · Shipping Box Size Calculator",
  "/how-to-choose-the-right-shipping-box-size/"
 ],
 [
  "How to Calculate Dimensional Weight · DIM Weight Calculator",
  "/how-to-calculate-dimensional-weight/"
 ],
 [
  "How to Choose the Right Poly Mailer Size · Poly Mailer Size Calculator",
  "/how-to-choose-the-right-poly-mailer-size/"
 ],
 [
  "How to Calculate Bubble Wrap for Packaging · Bubble Wrap Calculator",
  "/how-to-calculate-bubble-wrap-for-packaging/"
 ],
 [
  "How to Measure a Box for Shipping · Interactive 3D Box Measurement",
  "/how-to-measure-a-box-for-shipping/"
 ],
 [
  "How Many Products Fit in a Box? · Box Packing Calculator",
  "/how-many-products-fit-in-a-box/"
 ],
 [
  "How to Calculate Shipping Cost per Product · Postage and packing calculator",
  "/how-to-calculate-shipping-cost-per-product/"
 ],
 [
  "How Much Does It Cost to Print Your Own Labels? · Label Printing Cost Calculator",
  "/how-much-does-it-cost-to-print-your-own-labels/"
 ],
 [
  "Free Shipping Label Tools",
  "/shipping-label-tools/"
 ],
 [
  "Thermal Printer Guides",
  "/thermal-printer-guides/"
 ],
 [
  "How to Resize Shipping Labels Without Cutting Off Barcodes · Smart Shipping Label Resizer",
  "/how-to-resize-shipping-labels-without-cutting-off-barcodes/"
 ],
 [
  "How to Convert Shipping Label PDF to PNG or JPG · Free PDF to Image Converter",
  "/how-to-convert-shipping-label-pdf-to-png-or-jpg/"
 ],
 [
  "How to Compress Shipping Label PDFs Without Losing Barcode Quality · Free PDF Compressor",
  "/how-to-compress-shipping-label-pdfs-without-losing-barcode-quality/"
 ],
 [
  "How to Remove Blank Pages from Shipping Label PDFs · Free PDF Blank Page Remover",
  "/how-to-remove-blank-pages-from-shipping-label-pdfs/"
 ],
 [
  "How to Rotate Shipping Labels in PDF · Free Batch PDF Rotator",
  "/how-to-rotate-shipping-labels-in-pdf/"
 ],
 [
  "How to Merge Multiple Shipping Labels into One PDF · Free Shipping Label PDF Merger",
  "/how-to-merge-multiple-shipping-labels-into-one-pdf/"
 ],
 [
  "How to Split Shipping Labels into Separate 4×6 PDFs · Free Shipping Label PDF Splitter",
  "/how-to-split-shipping-labels-into-separate-4x6-pdfs/"
 ],
 [
  "How to Print 4×6 Shipping Labels at Home · Free Shipping Label PDF Converter",
  "/how-to-print-4x6-shipping-labels-at-home/"
 ],
 [
  "How to Convert A4 Shipping Labels to 4×6 · Smart Crop Presets",
  "/how-to-convert-a4-shipping-labels-to-4x6/"
 ],
 [
  "How to Print Shipping Labels on a Regular Printer · Print Layout Generator",
  "/how-to-print-shipping-labels-on-a-regular-printer/"
 ],
 [
  "How to Set Up a 4×6 Thermal Label Printer",
  "/how-to-set-up-a-4x6-thermal-label-printer/"
 ],
 [
  "How to Calibrate a Thermal Label Printer",
  "/how-to-calibrate-a-thermal-label-printer/"
 ],
 [
  "203 DPI vs 300 DPI Thermal Printer",
  "/203-dpi-vs-300-dpi-thermal-printer/"
 ],
 [
  "How to Choose the Right Thermal Label Size",
  "/how-to-choose-the-right-thermal-label-size/"
 ],
 [
  "How to Fix Thermal Printer Skipping Labels",
  "/how-to-fix-thermal-printer-skipping-labels/"
 ],
 [
  "How to Fix Thermal Printer Printing Blank Labels · Thermal Printer Troubleshooter",
  "/how-to-fix-thermal-printer-printing-blank-labels/"
 ],
 [
  "How to Keep Thermal Labels from Fading and Fix Faint Prints · Interactive Print Quality Checker",
  "/how-to-fix-faded-thermal-labels/"
 ],
 [
  "How to Print Multiple Shipping Labels on One Page · PDF Sheet Generator",
  "/how-to-print-multiple-shipping-labels-on-one-page/"
 ],
 [
  "Thermal vs Inkjet vs Laser Printer · Interactive Printer Cost Calculator",
  "/thermal-vs-inkjet-vs-laser-printer/"
 ],
 [
  "Avery 5160 vs. 8160 vs. 5260: Which Labels Fit Your Printer?",
  "/avery-5160-vs-8160-vs-5260/"
 ],
 [
  "Avery Labels Not Lining Up? How to Fix Print Alignment",
  "/avery-labels-not-lining-up/"
 ],
 [
  "Free Label Size Calculator",
  "/free-label-size-calculator/"
 ],
 [
  "How to Print Waterproof Labels at Home",
  "/how-to-print-waterproof-labels-at-home/"
 ],
 [
  "Avery Label Number Finder by Dimensions",
  "/avery-label-number-finder-by-dimensions/"
 ],
 [
  "Free Avery 22806 Canva Template for 2-Inch Square Product Labels",
  "/avery-22806-canva-template/"
 ],
 [
  "Free 2-Inch Round Canva Label Template for Avery 22807",
  "/avery-22807-canva-template/"
 ],
 [
  "Free Avery 22830 Canva Template for 9 Print-to-the-Edge Round Labels",
  "/avery-22830-canva-template/"
 ],
 [
  "Free Avery 5126 Canva Template for 2 Half-Sheet Labels",
  "/avery-5126-canva-template/"
 ],
 [
  "Free Avery 5160 and 8160 Canva Template for 30 Address Labels",
  "/avery-5160-canva-template/"
 ],
 [
  "Free Avery 5161 Canva Template for 20 Address Labels per Sheet",
  "/avery-5161-canva-template/"
 ],
 [
  "Free Avery 5162 Canva Template for 14 Address Labels per Sheet",
  "/avery-5162-canva-template/"
 ],
 [
  "Free 2 × 4-Inch Canva Label Template for Avery 5163 and 8163",
  "/avery-5163-8163-canva-template/"
 ],
 [
  "Free Avery 5164 Canva Template for 6 Shipping and Product Labels",
  "/avery-5164-canva-template/"
 ],
 [
  "Free Avery 5167 Canva Template for 80 Return Address Labels",
  "/avery-5167-canva-template/"
 ],
 [
  "Free Avery 5168 Canva Template for 4 Large 3½ × 5-Inch Labels",
  "/avery-5168-canva-template/"
 ],
 [
  "Free Avery 5195 Canva Template for 60 Return Address Labels",
  "/avery-5195-canva-template/"
 ],
 [
  "Free Avery 5266 Canva Template for Color-Stripe File Folder Labels",
  "/avery-5266-canva-template/"
 ],
 [
  "Free Avery 5294 Canva Template for 12 Round 2½-Inch Labels",
  "/avery-5294-canva-template/"
 ],
 [
  "Free Avery 5366 Canva Template for Color-Coded File Folder Labels",
  "/avery-5366-canva-template/"
 ],
 [
  "Avery 5395 Name Badge Maker and Canva Template",
  "/avery-5395-canva-template/"
 ],
 [
  "How to Print Avery 18660 Clear Address Labels from Canva",
  "/print-avery-18660-clear-labels-from-canva/"
 ],
 [
  "Free Avery 5302 Canva Template for Folded Tent Cards",
  "/avery-5302-canva-template/"
 ],
 [
  "Privacy Policy",
  "/privacy-policy/"
 ],
 [
  "Label templates",
  "/templates/"
 ],
 [
  "Author profile · Paper & Batch",
  "/author/"
 ],
 [
  "Editorial policy and corrections",
  "/editorial-policy/"
 ],
 [
  "About Paper & Batch",
  "/about/"
 ],
 [
  "Contact Paper & Batch",
  "/contact/"
 ]
]
// Both headers use native details for touch and keyboard navigation.
function enableMenuHover(nav){
  if(!nav)return
  const desktop=matchMedia('(min-width:951px) and (any-hover:hover)')
  const groups=[...nav.querySelectorAll('details')]
  for(const group of groups){
    const trigger=group.querySelector('summary')
    let timer,openedByHover=false
    function close(){
      clearTimeout(timer)
      openedByHover=false
      group.open=false
    }
    group.addEventListener('pointerenter',event=>{
      if(event.pointerType!=='mouse'||!desktop.matches)return
      clearTimeout(timer)
      if(group.open)return
      for(const other of groups)if(other!==group)other.open=false
      openedByHover=true
      group.open=true
    })
    group.addEventListener('pointerleave',event=>{
      if(event.pointerType!=='mouse'||!desktop.matches)return
      clearTimeout(timer)
      timer=setTimeout(()=>{
        if(!group.contains(document.activeElement)||document.activeElement===trigger)close()
      },220)
    })
    // A click immediately after hovering should keep the menu available.
    trigger.addEventListener('click',event=>{
      if(event.detail&&openedByHover&&group.open&&desktop.matches)event.preventDefault()
      openedByHover=false
    })
    group.addEventListener('focusout',event=>{
      if(desktop.matches&&event.relatedTarget&&!group.contains(event.relatedTarget))close()
    })
    group.addEventListener('keydown',event=>{
      if(event.key==='Escape'&&group.open)trigger.focus()
    })
    group.addEventListener('toggle',()=>{if(!group.open)openedByHover=false})
    desktop.addEventListener('change',close)
  }
}
enableMenuHover(document.querySelector('#pb2-nav, #nav'))
// The homepage has a different header but uses the same search index.
if(document.currentScript?.hasAttribute('data-search-only')){
  window.pbSearchPages=pages
  return
}
const get = id => document.getElementById('pb2-'+id)
const header=get('header'), nav=get('nav'), toggle=get('mobile'), search=get('dialog'), query=get('q'), results=get('results')
const menus=[...nav.querySelectorAll('details')]
function closeNav(){
  menus.forEach(menu=>menu.open=false)
  nav.classList.remove('pb2-open')
  toggle.setAttribute('aria-expanded','false')
}
menus.forEach(menu=>menu.addEventListener('toggle',()=>{
  if(menu.open) menus.forEach(other=>{if(other!==menu)other.open=false})
}))
toggle.onclick=()=>{
  if(nav.classList.contains('pb2-open')) closeNav()
  else {nav.classList.add('pb2-open');toggle.setAttribute('aria-expanded','true')}
}
document.addEventListener('click',e=>{if(!header.contains(e.target)||e.target.closest('a'))closeNav()})
header.addEventListener('focusout',e=>{if(e.relatedTarget&&!header.contains(e.relatedTarget))closeNav()})
const finder=document.querySelector('.pb2-hero a[href="#query"]')
if(finder)finder.onclick=()=>document.getElementById('query').focus()
document.addEventListener('keydown',e=>{
  if(e.key!=='Escape')return
  if(search.open){e.preventDefault();search.close()}
  if(nav.classList.contains('pb2-open'))toggle.focus()
  else menus.find(x=>x.open)?.querySelector('summary').focus()
  closeNav()
})
const clean=text=>text.toLowerCase().replaceAll('×','x').replace(/[^a-z0-9]+/g,' ').trim()
function show(){
  results.replaceChildren()
  const terms=clean(query.value).split(' '),seen=new Set()
  // Text with no letters or digits we index (for example Bengali) has no matches.
  const blank=query.value.trim()&&!terms[0]
  for(const [title,url] of blank?[]:pages){
    const haystack=clean(title+' '+url)
    if(seen.has(url)||!terms.every(term=>haystack.includes(term))) continue
    seen.add(url)
    const a=document.createElement('a')
    a.href=url;a.textContent=title
    results.append(a)
    if(!query.value&&results.childElementCount===7)break
  }
  if(!results.childElementCount)results.textContent='No matches. Try an Avery number or a shorter search.'
  results.scrollTop=0
}
get('search').onclick=()=>{closeNav();query.value='';show();search.showModal();query.focus()}
query.oninput=show
query.onkeydown=e=>{if(e.key==='Enter')results.querySelector('a')?.click()}
search.querySelector('button').onclick=()=>search.close()
search.onclick=e=>{if(e.target===search||e.target.closest('a'))search.close()}
const main=document.querySelector('main[data-pb=guide]')
if(!main||main.querySelector('nav[aria-label="Article contents"],nav[aria-label="On this page"]'))return
const by=main.querySelector('.pb2-by')
const sections=[...main.querySelectorAll('h2')].filter(h=>h.offsetWidth&&!h.closest('fieldset,dialog,form,.workspace,details,[hidden],aside,.panel,figure')&&h.textContent.trim())
if(!by||sections.length<2)return
const toc=document.createElement('details')
toc.className='pb2-toc'
const title=document.createElement('summary')
title.textContent='On this page'
toc.append(title)
sections.forEach((h,index)=>{
  if(!h.id)h.id='pb2-section-'+(index+1)
  const a=document.createElement('a')
  a.textContent=h.textContent.trim()
  a.href='#'+h.id
  a.onclick=()=>{toc.open=false}
  toc.append(a)
})
by.after(toc)

})();
