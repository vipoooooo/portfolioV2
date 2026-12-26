export type PieceName = "booth" | "player" | "statue" | "clock" | "badge";

type Look = "--day" | "--night" | "--day-phone" | "--night-phone" | "--day-short" | "--night-short";

/** Tiny pictures of the pieces, made with tools/previews. */
export const previews: Record<PieceName, Record<Look, string>> = {
  booth: {
    "--day": "url(data:image/webp;base64,UklGRvAAAABXRUJQVlA4IOQAAAAQBwCdASooABYAPrFQnksnJKKhqrgMAOAWCWgAtRgZxJ4qsJwvWdZhYOWkJmp4akQez8/GZiWMva4ucnpc4LtlAAD+9sZr4iUiKTppeqhJFeDSX2/jbr+h3WJH/xTn/B1q7r6U3vDIeSfMwRhuw8/0HHW6DRch/4lwMFBqSAzyM+SEByQp/ggM7ZXv7d7ebcU++ZA5mP16aXosqZ4r7Ud3Z2I+YawdSWv2avcfW7CuYB8M2a/NH0/SayJ9jGeM9RH4eCcruk5GCM4h8r0akq6HHGF8tkEKt32cu22Akg4aGrgyYAA=)",
    "--night": "url(data:image/webp;base64,UklGRs4AAABXRUJQVlA4IMIAAADwBQCdASooABYAPq1EnkmmI6MhMBVdUMAViWIAnTLHAGg5CjLIGRumOEbGxNdpkhMqlSrNiGA3gAD+/KqoAmZfl6roxjmUNS436IYq357ah8/0bc/ELHdWm7FBAnX+dPXolAins+9TONi13sM1cGhjyhYH+rKZ6eOjluKJg39jxqYQigxp+BioiCt0kJYSq3iv/4CDg1SOOTXlYyLmOehYkcds1QGaMRUfC77eZbZq9zUYLEvhm9ujbVaY6g48pYAAAA==)",
    "--day-phone": "url(data:image/webp;base64,UklGRigBAABXRUJQVlA4IBwBAADQBgCdASoYAC0APrFMoEunJCMhpWzI4BYJbACpJ7SI8Ec83utlb6g2tiITCWtLye1dSXDXsmHVtCMStwcXiQAA/vGCSsvtWSgLfTkTuvt9FIrwT0+X7nE/WR8eyftKir1kRQYbY4TFQpjfWrJT63bWKgvkoDiktcr8JeQIqjf62ueOgi5BEpIj1wqF9US94JOReuznbMq9c1p0fPi/xK1mCbl0Uo52FwoeChJ3uU42geNc8k6x/YiUJ+vFJ8QljAlFjAJmAkIE8qy9IB0luNQehzpuAIaWxJPCmzafGuKqTzMzvIBtjmO7htBIR9r2vF+DSY6y/7As/JGGA8yT8Q79j9TXO2ugdRPS5Ev/3b+JdvDr0vlYmLCJj4lAAA==)",
    "--night-phone": "url(data:image/webp;base64,UklGRvoAAABXRUJQVlA4IO4AAACQBgCdASoYAC0APqlEm0mmI6KhMBqtUMAVCWgAqRVciFIDYfgK7Lm8hKbh2XLZgAqbBtjbKSTPwhbknak4AP79dGjFnUolzCx+EVmcrWr8nBkSG+WYehNhyayFPb6FLr9x5141jbqY31n+xwVSLLRcMLbPgWJVEXtXQRDvqsCpPEit/1mmx3jq8ZxK+aQXsnsgOjMoiyekYgWKO9ZyHufSyv46VqwOUqjczAw0eOLXrWIYMEh+9qPJEnyLbbfP2drTXjTM4116qxpLJIekvUXYMJWM0ks2yDPAPrbZC8RiBT7Vq2FlFCCY6e54lwAA)",
    "--day-short": "url(data:image/webp;base64,UklGRhIBAABXRUJQVlA4IAYBAABQBwCdASoYACMAPrFGn0snI6KhsBVaqOAWCWwAp0faeg/AMqzsl8ECPRomxc2Wd6NRjrJ54gemy5ec8GI0pdZRwORQAP715Z8ls1Jz+ZAAal4AEVEuF5yGT3j+54gOsj/HZIMMTg7rZVQ2s1A5D+o7lIdCFtThgIO+rINb97JJGXIImlVlyi8Xhf/T4mPYoRe7W4FJ+xm3SoqpcMqc71zpif/ELNdfKMdHylLPEBzu+o66VG5JPhQasKRFp/byRwB2zBlVFxaPwYnZ4k61SWwX35u/gnosb2YAe1LENyKo896PneUMqT03QaVh6Z0oAbk1RQeZzEdlRajX5IAodAaZvIVbqAAA)",
    "--night-short": "url(data:image/webp;base64,UklGRtgAAABXRUJQVlA4IMwAAAAQBgCdASoYACMAPqE+mEmmIyKhNUgAwBQJZgCsMvZ+4DJbz0L3Q4CUWXkNuX33b9/iOg7muYj+gdAA/vlQ25ScXUo3k+tjXBmEQzIOPyd5P7eABlgniP0zGXZHmSm3XqLQ0RxLpFe5tyRLhSb56iqztozKseFPceg2BWF1tEmLKg/qBs1MclSqYSHTs9PJQMpsQW70MM66ZT/iRf4N+RtIi8itWGn/qRLxLHHpFSGpxzU7h3t0sXaJN1l85MNK0s1alLb5xEE8Uc4uIAA=)",
  },
  player: {
    "--day": "url(data:image/webp;base64,UklGRqwAAABXRUJQVlA4IKAAAACQBQCdASooABYAPqVEm0mmJCKhNVv4AMAUiWQAwCghX8NogowQjxZ7B31boQrKO7ret8CyAAD++K4uVMD6MI0X9Qbnaf5RMp9P5Zx//4w76Gxr5GjN5BfpFNyYY8FX6BXUR85QR3icdWT1UqUfEOCd8eSr4bqHUjsqpfpo8WrS/bB6KHo8D1LCuX0OzCZCVCOgq384WFN3NdqOTqVgAAAA)",
    "--night": "url(data:image/webp;base64,UklGRqIAAABXRUJQVlA4IJYAAAAQBgCdASooABYAPqFImUmmJKKhNVv4AMAUCWYAvVghX8bPBue6UyYFE/hbqNBbCqdgdffcMr7yTgAA/vdzpvBjnw7QEx1MAggxn4fEzMp+V/NTRqAtFbYuE4QYnVDbW0GwK+wPIBh5OXuaxG80lJCUIqKMkq7wLMxrGu7IhGxsF2eR3AABmefdKUJ6Of03nZ3EdRIwAAA=)",
    "--day-phone": "url(data:image/webp;base64,UklGRvYAAABXRUJQVlA4IOoAAABQBgCdASoYAC0APrFMm0qnJCIhqqwA4BYJYgDH5EXuZPycgjcBwO5kFzsMPyWmwtih/qnG/d3uWIU4AAD+/b5dX5OzaIxU+k1zU+D5bQJnP4Qb3UsyTSo+0YeV5UQeodfiJtsG5SIZt+HXP7CcDaSVFc/Tg5H7JFFf/lwskWMzXD8WX9qebfW3pGnWh/f0hUyFkhJJml17XU0L6LpsUvQ9vuV6R+O4PSLOZ3J7MWlLSenRzl6VuWd7rM71vdSbm+sNATGbXjnZBAivzBgvoVj5B3xU+KY2XqNIRyPGELZJTp7TuTVNsnZIAAA=)",
    "--night-phone": "url(data:image/webp;base64,UklGRuwAAABXRUJQVlA4IOAAAADwBgCdASoYAC0APqlEnEmmI6MhMBqtUMAVCWQAuwA6fX9Eb8W/I3qS/6GpYsA3SEEHjkOVqHozotyinfqi4dIAAP76Xm6J/Juv40L5FOcRtirsXccSnM1/VnrOXcFcf/A4w1Fn9kUEBI2MGsEEeMKfiNpGRHnajLWqtTvzODUX5a6gvfa/0jQ+gxZhX75woFxV0HdNyaoEpB59Xh106n1jmtePkkgol7k3UHLnZB4CrdorLYnIvSrRanDIGhaf31th+6imBsnUfJXhzziGjL31cl3Z6rwa0nXFYClZWYAAAA==)",
    "--day-short": "url(data:image/webp;base64,UklGRpwAAABXRUJQVlA4IJAAAADQBACdASoYACMAPrFKoEunJCMhsBVYAOAWCWcAxcgubWW07tLRgG41LQ/rou+wAAD++hBTQomqkWbCNTzZztPu+s0B+RSoXvSh8bhYimkTNHNZ03Pd5lPYxEOlZ0vVu3+tlfWaiD9De3qNDQ+ydz2/ecw+L/4aoeVpJ+xRv+y1mFm7pvw4+d1xGVI2QalQ4AA=)",
    "--night-short": "url(data:image/webp;base64,UklGRpgAAABXRUJQVlA4IIwAAACwBQCdASoYACMAPrFInEsnJCKhsBVaqOAWCWcAyFwubWYDrYxipKfEj/knAr7kL5AV1/9DglgA/vkKaL/6CdzCRkB0mpGaBiPvSatzpe6OxVPME42FcBBNElFTJwHWHQNE4//jtZx7+d8ZCM8L1J7hO7Hc1mQpY5ZvsDEKQBPgQtFE2+CnzTKgGWgAAA==)",
  },
  statue: {
    "--day": "url(data:image/webp;base64,UklGRmQAAABXRUJQVlA4IFgAAAAQBACdASooABUAPq1MnEmmJKKhMBqqqMAViWkAzyg9A4FDiN84N3DzAAD+9iicpmm/krCd7EF1g5bWJ2728/9DAIMQERkNvUVIF7hVA0Q2kPHdqQcwAAAA)",
    "--night": "url(data:image/webp;base64,UklGRoAAAABXRUJQVlA4IHQAAAAQBQCdASooABUAPqFIm0mmJKKhNVv4AMAUCWUAyRBRfWboW+Q7jNqTsQRSbnjxi/vAAP75CnOewi/fzGHQjtjU5GNO4l/ceCsN2F9bIvK7u29lHWMSpiKSHXOxyksZmoLRX7p0HRjJOwCSGZI9H2LigAAAAA==)",
    "--day-phone": "url(data:image/webp;base64,UklGRooAAABXRUJQVlA4IH4AAAAQBQCdASoYAC0APpU8lkmlo6IhOrzIALASiWkAAS+arsuNckCfws5zJjMHKwXepuAAAP75iK7zV8J6CyxdcgQg+GsNF5TpbtdSZETVxR4nkba2hqdPelx7KxLArL9RJX4Sptpr3lqQEKiAKbinLG181tqm3faQIY/AAUcAAAA=)",
    "--night-phone": "url(data:image/webp;base64,UklGRr4AAABXRUJQVlA4ILIAAAAwBgCdASoYAC0APqlCmkmmI6IhNVgMAMAVCWUAuGMYCk/MpiWKHGmmtM3Mg2sbPkIS95OZ04gIvd4AAP78/zIjG7z9u/GcR9/bbcLMQdSzTKQScxHJam+TJo/yQ6e53H4nV6QK+qEGB4NeEJz4UzWJLgBUkt73krvJoD8W9NBaIwVEmBqCAMz+0oFudjiqKzf1UctLa6tTsb3uwb1dMkNZWmQ9Hntcl5vZGHxFu4rmcW4A)",
    "--day-short": "url(data:image/webp;base64,UklGRogAAABXRUJQVlA4IHwAAAAwBQCdASoYACMAPqVGmkmmJCKhNVv4AMAUiWkA0MwhX8CNQaKRrgRJ2C4/f1aAgSQMAAD++Kyo1WoF6s56kLbNarK+2uS3DnosWzuCZ1dC4vO6Gm1rrvjKIgL050QLr+ZL6o9rdA84VfLJJclCqyf8OgOjGiVDbjQAAAAA)",
    "--night-short": "url(data:image/webp;base64,UklGRqYAAABXRUJQVlA4IJoAAAAwBQCdASoYACMAPrFGnkonI6KhtVQIAOAWCWUAw3A5X8BCt/F1jwb3Pycn2oRVqn6JsAD++cAm2Zmfk1NebQRX+GO3pmDuyE86Y4aKvwoNKMjB8q79smy/eCJ6eoY2Nbyk+JIv2FmP0GlgS69ePgF6djqhOZUF5h+DKJ2zFYVAnEie/6IAenFfNo/ox701ns4D8ocBhPSYAAAA)",
  },
  clock: {
    "--day": "url(data:image/webp;base64,UklGRnwAAABXRUJQVlA4IHAAAADQBACdASooABYAPqlGnUmmJCMhNVv4AMAVCWkA0nBRfWbm4ZK6aYRwxJYKeGJCkAD++yiFbQXY8mDWf2j09IlbmNWb9+KiuSSoU1dgLLF5pLS/G0Y4ajpYUNx0Wt++PFwDRqdGHJHxn9df6K0pEMAA)",
    "--night": "url(data:image/webp;base64,UklGRp4AAABXRUJQVlA4IJIAAAAwBgCdASooABYAPpk+mkmlo6KhNUwAsBMJZQDE2Cza3/spVeR9o2116CbxzOcmwdzU6tcHWWbn2AwAAP74TPLeZpYtq7ukBXJzJftEXSHCeL1qaxcVoZTx+CX4F6YILC7uA3DfgXd6PqirYLbANGgJhF6KbWkk7Xa2dBQ1YCPRk/LIzslLo9foHmx4uwtEuAAAAA==)",
    "--day-phone": "url(data:image/webp;base64,UklGRoQAAABXRUJQVlA4IHgAAAAQBACdASoYAC0APqlCm0mmI6KhOrM4AMAVCWkAAPlkmBfH7eNtWZ5ngAD++FC+81fCQyurYvaHywtYJb/25yE7DitWwnQQQp2RHc9DAtXP5CioNN9OTW+knUzrsvQDLV4jNRHSJ/LYzKveSVHf/ONusEz1CUAAAAA=)",
    "--night-phone": "url(data:image/webp;base64,UklGRqIAAABXRUJQVlA4IJYAAADQBQCdASoYAC0APrFKoEsnJCMhqrgMAOAWCWcAvOBF7WXpko18AtSzjS60oKGGslgYa6+/Ld+sAP765sMC/aktxrO7tHS5No7+uhveMvGxvDdS5srlwWFSGsTauHQlFCvRIwgEORnYsK/O5AzAuk5w6DDtgloiVyvrKy036jx/xBtydstzIOgl0PU2cIso7TMNOoV4AAA=)",
    "--day-short": "url(data:image/webp;base64,UklGRoYAAABXRUJQVlA4IHoAAADwBACdASoYACMAPrFMoEsnJCMhsBVYAOAWCWkAxvQ15EFBOONoCIfxznRYzCq8oAAA/vYur6Li8L+t1L6kk9IVY7oHkwo+dHkUCDESABUEuiDdE3HKr0iislc6suqSS+3RJbHFOoLgwng93knSDwyXZgRbrcaPzoAAAA==)",
    "--night-short": "url(data:image/webp;base64,UklGRqAAAABXRUJQVlA4IJQAAAAQBgCdASoYACMAPq1InEmmJCKhNVQIAMAViWcAwNw5X8Eokg8DWK9oRofb/7a/Fuu/01Ir8iJgUAAA/vkOl6kK6yrDzoUuF2CjsF4axHm41tQRr5gj98bN3f2ZFClOKtOpaEvDLq2mQ1/At7nBFdcxghPs7zPvNNgIPlVKE+sqWEeZihIdTMusdaTIYRCqcEYTAAAA)",
  },
  badge: {
    "--day": "url(data:image/webp;base64,UklGRmgAAABXRUJQVlA4IFwAAABwBACdASooABYAPpFAlUmlpKIhOrzIALASCWcA0Mxu4vuo1udN1tdyZY9dgAD++MKhMxJMKJcjwZc0Pfba05J/cTu9DiBwjptDYfCkk0bd7x++a1HAeey4FVAAAA==)",
    "--night": "url(data:image/webp;base64,UklGRoYAAABXRUJQVlA4IHoAAABQBQCdASooABYAPplAmEmlpCKhOrmYALATCWUAyFxmUODHBkTPjjcfiBLARgbBuk38uwAA/vdWMpEd8wD65Orcb4wh3yMiDR+twYyKwg+T+3pEyEwenSQA3Z4Nlv6YjDzaoXUzQGKR8cED9t7X+lxvPg920vN0WIAAAA==)",
    "--day-phone": "url(data:image/webp;base64,UklGRroAAABXRUJQVlA4IK4AAABwBgCdASoYAC0APqFAmkmmI6KhOrZoAMAUCWUAx2xQ374AGPaDTGczTHQFErqfO3BPDkLWufZuHZiM5dAA/vwTwqwr34JIOQdE6SxH+Ui88yJI6fZBE8ssmvXWz8euwTKwmBO85Bb7qFtmCerlMeKN2+XxiieV90J75RpAuYz1jdMQedE/YWVh2L1ATLnzBuOI1Mk9PGM414nQm8lXrwUsr96bIaxypgiS0fAyAAA=)",
    "--night-phone": "url(data:image/webp;base64,UklGRuwAAABXRUJQVlA4IOAAAADQBgCdASoYAC0APrFQn0unJKKhqrgKAOAWCWUAwNw6fWvZY+VVMkoYo7xe3evI+2lopQEeyBhbp1w7DNeB4DAA/vrqbe6pvR0qHCvY+//lX38qpbHSo0rxEY6DSnWdpCAliF94waJV45+ga50zdARmVMJpytSxywlXa4lZEML6SKKQRTDPLf+xPJZAeYnX4Ttypq8PI0hydbIHVtxa4taKSRGq0Bex39pNKs9ooDlGvzH2RBtPm3fepcFJcup5TIc2w2emu2r1veb/lXUnpJcT3jav2zZth7VLEzb00jgAAA==)",
    "--day-short": "url(data:image/webp;base64,UklGRoYAAABXRUJQVlA4IHoAAAAQBQCdASoYACMAPrFMokunJCMhqrgKAOAWCWcAzJQitnwmuxIHh6zdCED3DNvZxkAAAP76GUaS0g1JzPxXLbC946ITkqPDqWX9hX8XjXMuqp1ATmkWH4iVoOw66dRmafnNFolK1nTAKx3zsI/p3dL5ipbvqashqwgAAA==)",
    "--night-short": "url(data:image/webp;base64,UklGRroAAABXRUJQVlA4IK4AAABQBgCdASoYACMAPq1GnkmmI6KhMBVdUMAViWUAxzAubWNUGGndPN+7xVzqOA7LF2WL951w+8yoNBsEAAD++RBj5OL8axhZpVdRoescYXS1djJbTyuSmnOO13IJYtH7957ZFN80RTpa2gw+qg/Orw/wilKZaUtPnRbcZOX7T41mirMeZXRBUOAOFmYYYVOyu794G8BmzNnhPRq1YYXa2sWUqksmWpQXtYFe96AZgAA=)",
  },
};
