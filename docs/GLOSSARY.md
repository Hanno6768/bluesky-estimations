# Sudanese site terminology

Use this list for review with a Sudanese engineer. The wording in [Arabic messages](../messages/ar.json) feeds the forms, material schedules, copy and print views, and Excel. The matching [English messages](../messages/en.json) use the same keys. Change the Arabic entries there, then review the workbook and both form layouts. The client confirmed the company name **بلو سكاي الهندسية**. The single `brand.name` entry also supplies the Arabic logo generator.

## Trades and materials

| English                           | Arabic                     | Where it appears                                             |
| --------------------------------- | -------------------------- | ------------------------------------------------------------ |
| Construction materials calculator | حاسبة مواد البناء          | Product title, metadata and workbook                         |
| Concrete                          | الخرسانة                   | Module, grade input, results and sheet title                 |
| Compressive strength / grade      | العيار                     | Concrete presets, custom input and recap                     |
| Custom grade                      | عيار آخر                   | Concrete grade selector                                      |
| Compressive resistance            | المقاومة                   | Provisional concrete explanation                             |
| Mix                               | خلطة                       | Mix explanation and mortar labels                            |
| Reference mixes                   | خلطات مرجعية               | Concrete explanation                                         |
| Building works                    | أعمال المباني              | Module, item group and Excel                                 |
| Masonry                           | المباني                    | Compact trade selector                                       |
| Brick or block type               | نوع الطوبة أو البلوك       | Wall form and recap                                          |
| Brick                             | الطوبة                     | Size and type labels                                         |
| Single brick (count)              | طوبة                       | Material unit and Excel                                      |
| Red clay brick                    | طوب أحمر                   | Type selector and material schedules                         |
| Cement block                      | بلوك اسمنتي                | Both sizes in selector and schedules                         |
| Single block (count)              | بلوكة                      | Material unit and Excel                                      |
| Block size                        | مقاس البلوك                | Block selector                                               |
| Brick size                        | مقاس الطوبة                | Fixed red brick dimensions                                   |
| Mortar                            | المونة                     | Wall, plaster and tile inputs, assumptions, output breakdown |
| Cement                            | أسمنت                      | Mix order, rates, materials, summary and workbook            |
| Sand                              | رملة                       | Mix order, rates, materials, summary and workbook            |
| Gravel                            | زلط                        | Concrete output and summary                                  |
| Mortar mix (cement to sand)       | خلطة المونة (أسمنت : رملة) | Wall selector and locked plastering value                    |
| Plastering works                  | أعمال البياض               | Module, group and Excel                                      |
| Plaster                           | البياض                     | Selector and thickness                                       |
| Painting works                    | أعمال الطلاء               | Module, group and Excel                                      |
| Painting                          | الطلاء                     | Selector and coats                                           |
| Primer                            | برايمر                     | Quantity, coverage and Excel                                 |
| Finish paint                      | بوية                       | Quantity, coverage and Excel                                 |
| Paint coats                       | عدد أوجه الطلاء            | Paint selector and recap                                     |
| One coat                          | وجه                        | Paint selector and recap                                     |
| Two coats                         | وجهين                      | Paint selector and recap                                     |
| Three coats                       | ثلاثة أوجه                 | Paint selector and recap                                     |
| Tiling works                      | أعمال البلاط               | Module, group and Excel                                      |
| Tiles                             | بلاط                       | Selector and material schedule                               |
| One tile                          | البلاطة                    | Tile area and side measurements                              |
| Single tile (count)               | بلاطة                      | Material unit and Excel                                      |
| Mortar bed                        | فرشة المونة                | Tiling form and recap                                        |
| Cutting and breakage              | القطع والكسر               | Tiling allowance                                             |

## Measurements and calculation details

| English                              | Arabic                                                  | Where it appears                      |
| ------------------------------------ | ------------------------------------------------------- | ------------------------------------- |
| Dimensions                           | الأبعاد                                                 | Method switch and recap               |
| Length                               | الطول                                                   | Concrete input                        |
| Width                                | العرض                                                   | Dimensions                            |
| Height                               | الارتفاع                                                | Dimensions                            |
| Height or thickness                  | الارتفاع أو السمك                                       | Concrete depth                        |
| Volume                               | الحجم                                                   | Direct method                         |
| Concrete volume                      | حجم الخرسانة                                            | Breakdown                             |
| Area                                 | المساحة                                                 | Direct method                         |
| Surface area                         | مساحة السطح                                             | Method label and breakdown            |
| Wall length                          | طول الحائط                                              | Building form and recap               |
| Wall height                          | ارتفاع الحائط                                           | Building form and recap               |
| Wall thickness                       | سمك الحائط                                              | Building dropdown and recap           |
| Half brick                           | نص طوبة                                                 | First wall thickness                  |
| One brick                            | طوبة                                                    | Second wall thickness                 |
| One and a half bricks                | طوبة ونص                                                | Third wall thickness                  |
| Two bricks                           | طوبتين                                                  | Fourth wall thickness                 |
| Plaster thickness                    | سمك البياض                                              | Plastering input                      |
| Fixed                                | ثابتة                                                   | Locked plaster mix                    |
| Tile size                            | مقاس البلاطة                                            | Tiling method                         |
| Tile height                          | ارتفاع البلاطة                                          | Tile side input                       |
| Tile width                           | عرض البلاطة                                             | Tile side input                       |
| Tile area                            | مساحة البلاطة                                           | Direct tile input and breakdown       |
| Area to tile                         | المساحة المراد تبليطها                                  | Surface dimensions                    |
| Mortar bed thickness                 | سمك فرشة المونة                                         | Bed input and recap                   |
| Thickness in metres                  | السمك بالمتر                                            | Converted layer thickness             |
| Number of layers                     | عدد الطبقات                                             | Masonry breakdown                     |
| Face area with joints                | مساحة الوجه مع اللحامات                                 | Masonry breakdown                     |
| Mortar joints                        | لحامات المونة                                           | Building assumptions                  |
| Joint volume before waste            | حجم اللحامات قبل الهالك                                 | Building breakdown                    |
| Quantity before waste                | العدد قبل الهالك                                        | Building and tiling breakdown         |
| Waste                                | الهالك                                                  | Allowance calculations                |
| Net area                             | المساحة الصافية                                         | Tile allowance                        |
| Mortar volume                        | حجم المونة                                              | Building, plastering and tiling       |
| Wet mortar                           | المونة الرطبة                                           | Plastering assumptions                |
| Primer area                          | مساحة البرايمر                                          | Painting breakdown                    |
| Total coated area                    | مساحة كل أوجه البوية                                    | Painting breakdown                    |
| Primer coverage                      | تغطية البرايمر                                          | Painting breakdown                    |
| Paint coverage                       | تغطية البوية                                            | Painting breakdown                    |
| Cement, sand, gravel per cubic metre | أسمنت للمتر المكعب، رملة للمتر المكعب، زلط للمتر المكعب | Reference rates                       |
| Calculation breakdown                | تفاصيل الحساب                                           | Supporting arithmetic                 |
| Reference grade range                | نطاق العيار المرجعي                                     | Concrete working values               |
| Linear interpolation                 | التدرج الخطّي                                            | Custom concrete grades between ranges |

| Waste allowance | نسبة الهالك | Masonry and tile references |
| Tile cutting waste | هالك قص البلاط | Tile reference |

## Units and pricing

| English                            | Arabic            | Where it appears                  |
| ---------------------------------- | ----------------- | --------------------------------- |
| Metre, centimetre                  | م، سم             | Dimensions and input equivalents  |
| Square metre, square centimetre    | م²، سم²           | Surfaces, tile area, schedules    |
| Cubic metre, cubic centimetre      | م³، سم³           | Volume and auto-scaled quantities |
| Kilogram, metric tonne             | كجم، طن           | Cement                            |
| Newton per square millimetre (MPa) | نيوتن/مم² (MPa)   | Strength                          |
| US gallon                          | جالون أمريكي      | Primer and paint                  |
| Square metres per US gallon        | م²/جالون أمريكي   | Paint coverage                    |
| Kilograms per cubic metre          | كجم/م³            | Cement rate                       |
| Cubic metres per cubic metre       | م³/م³             | Sand and gravel rates             |
| Piece, layer                       | قطعة، طبقة        | Count and layer breakdown         |
| Unit price                         | سعر الوحدة        | Editable workbook column          |
| Total cost                         | التكلفة الإجمالية | Formula column in Excel           |

## Review procedure

1. Confirm the spelling of the company name and local usage of the primer, paint and block count labels.
2. Review the exact four wall thickness names in selector order. Confirm the assumed layer mapping separately from the words.
3. Verify both masonry ratios and the plastering ratio with the cement number first in both directions.
4. Compare a bilingual estimate on screen, in copied text, on paper and in a downloaded workbook. Review [calculation assumptions](FORMULAS.md) before approving anything for purchasing.
