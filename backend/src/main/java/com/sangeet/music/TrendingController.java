package com.sangeet.music;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/trending")
public class TrendingController {

    private final JioSaavnTrendingService trending;

    public TrendingController(
            JioSaavnTrendingService trending
    ) {
        this.trending = trending;
    }

    @GetMapping("/songs")
    public List<SongDto> songs(

            @RequestParam(defaultValue = "100")
            int limit,

            @RequestParam(required = false)
            String language

    ) {

        return trending.trending(
                limit,
                language
        );
    }
}