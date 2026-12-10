PhotoZone Cloud - vision files (open source, MIT licence, from npm: @vladmandic/human 3.3.6, @vladmandic/human-models 3.0.4, @vladmandic/face-api 1.7.15).
Upload this whole "vendor" folder to  cdn.photozonegraphy.com/js/cloud/vendor/   (keep the sub-folders).
Primary:  human/  (faces: BlazeFace + FaceRes, animals: CenterNet COCO; backup animals: NanoDet COCO)
Backup :  face-api/  (faces: TinyFaceDetector + FaceRecognitionNet) - used automatically if "human" cannot load.
Nothing here is called until a person switches on "People & pets" in Cloud settings.

ocr/  (Search inside photos, opt-in): Tesseract.js 7 (Apache-2.0, npm tesseract.js@7.0.0 + tesseract.js-core 7.0.0) and the English "best_int" model (@tesseract.js-data/eng 1.0.0). Runs in the browser only.
