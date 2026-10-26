PhotoZone Cloud - vision files (open source, MIT licence, from npm: @vladmandic/human 3.3.6, @vladmandic/human-models 3.0.4, @vladmandic/face-api 1.7.15).
Upload this whole "vendor" folder to  cdn.photozonegraphy.com/js/cloud/vendor/   (keep the sub-folders).
Primary:  human/  (faces: BlazeFace + FaceRes, animals: CenterNet COCO; backup animals: NanoDet COCO)
Backup :  face-api/  (faces: TinyFaceDetector + FaceRecognitionNet) - used automatically if "human" cannot load.
Nothing here is called until a person switches on "People & pets" in Cloud settings.
